import { describe, expect, it } from 'vitest'
import * as z from 'zod'
import { assertSameOrigin, attachment, mergePatch, parse, readBody } from '@fairgarden/id/lib/server/api-http'
import { ApiError } from '@fairgarden/id/lib/server/errors'
import { siteFor } from '@fairgarden/id/lib/server/site'

describe('mergePatch', () => {
  // The examples from RFC 7386, appendix A.
  it.each([
    [{ a: 'b' }, { a: 'c' }, { a: 'c' }],
    [{ a: 'b' }, { b: 'c' }, { a: 'b', b: 'c' }],
    [{ a: 'b' }, { a: null }, {}],
    [{ a: 'b', b: 'c' }, { a: null }, { b: 'c' }],
    [{ a: ['b'] }, { a: 'c' }, { a: 'c' }],
    [{ a: 'c' }, { a: ['b'] }, { a: ['b'] }],
    [{ a: { b: 'c' } }, { a: { b: 'd', c: null } }, { a: { b: 'd' } }],
    [{ a: [{ b: 'c' }] }, { a: [1] }, { a: [1] }],
    [['a', 'b'], ['c', 'd'], ['c', 'd']],
    [{ a: 'b' }, ['c'], ['c']],
    [{ a: 'foo' }, null, null],
    [{ a: 'foo' }, 'bar', 'bar'],
    [{ e: null }, { a: 1 }, { e: null, a: 1 }],
    [[1, 2], { a: 'b', c: null }, { a: 'b' }],
    [{}, { a: { bb: { ccc: null } } }, { a: { bb: {} } }],
  ])('%j patched with %j is %j', (target, patch, result) => {
    expect(mergePatch(target, patch)).toEqual(result)
  })
})

describe('parse', () => {
  it('names every invalid field, under a prefix', () => {
    const schema = z.object({ name: z.string().min(1), age: z.number() })
    try {
      parse(schema, { name: '', age: 'x' }, 'spec')
      expect.unreachable()
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError)
      const status = (error as ApiError).toStatus()
      expect(status).toMatchObject({ kind: 'Status', status: 'Failure', code: 422, reason: 'Invalid' })
      expect(status.details?.causes?.map((cause) => cause.field)).toEqual(['spec.name', 'spec.age'])
    }
  })
})

describe('readBody', () => {
  const request = (body: string, type: string) =>
    new Request('http://id.test/', { method: 'POST', body, headers: { 'content-type': type } })

  it('reads JSON and merge patches', async () => {
    expect(await readBody(request('{"a":1}', 'application/json; charset=utf-8'))).toEqual({ a: 1 })
    expect(await readBody(request('{"a":null}', 'application/merge-patch+json'))).toEqual({ a: null })
  })

  it('refuses anything else', async () => {
    await expect(readBody(request('a=1', 'application/x-www-form-urlencoded'))).rejects.toMatchObject({ code: 415 })
    await expect(readBody(request('{', 'application/json'))).rejects.toMatchObject({ code: 400 })
  })
})

describe('attachment', () => {
  it('is a file to save, under a name no header or file system trips on', async () => {
    const response = attachment(new Uint8Array([1, 2, 3]), 'application/gzip', 'policy-26.12.01-alpha.4+3f9a2c1e4b5d.tar.gz')
    expect(response.headers.get('content-type')).toBe('application/gzip')
    expect(response.headers.get('content-length')).toBe('3')
    expect(response.headers.get('content-disposition')).toBe('attachment; filename="policy-26.12.01-alpha.4+3f9a2c1e4b5d.tar.gz"')
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]))
    expect(attachment(new Uint8Array(), 'text/plain', '../a"b\r\nX: é.txt').headers.get('content-disposition')).toBe(
      'attachment; filename="..-a-b--X---.txt"'
    )
  })
})

describe('assertSameOrigin', () => {
  const site = siteFor('one.test', { base: 'http://localhost:3010' })
  const from = (origin?: string) =>
    new Request('http://localhost:3010/api/v1alpha1/accounts/me', {
      method: 'PATCH',
      headers: { host: 'localhost:3010', ...(origin ? { origin } : {}) },
    })

  it('lets through the same origin, and requests without one', () => {
    expect(() => assertSameOrigin(from('http://localhost:3010'), site)).not.toThrow()
    expect(() => assertSameOrigin(from(), site)).not.toThrow()
  })

  it('refuses another site', () => {
    expect(() => assertSameOrigin(from('https://evil.example'), site)).toThrow(/Cross-site/)
  })
})
