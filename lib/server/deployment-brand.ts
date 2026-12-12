import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, type Dirent } from 'node:fs'
import path from 'node:path'
// Relative, as the CLI loads this with Node, which resolves no alias.
/* eslint-disable no-relative-import-paths/no-relative-import-paths */
import type { Logo, LogoImage, Logos } from '../brand.ts'
import { parseName, type Name } from '../names.ts'
/* eslint-enable no-relative-import-paths/no-relative-import-paths */

/**
 * The name and logos a deployment is built with, from `brand/` in the
 * repository that deploys it: see `brand.ts`. Apart from that, as the config
 * reads the name from here.
 *
 * Loaded natively by the CLI as well, so it keeps to syntax Node can strip.
 */

export const TYPES = { svg: 'image/svg+xml', png: 'image/png' } as const
export type Extension = keyof typeof TYPES

/** Larger than any logo needs to be, and small enough to pass through a function. */
const MAX_BYTES = 512 * 1024

export interface LogoFile {
  bytes: Uint8Array<ArrayBuffer>
  type: string
}

export class LogoError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'LogoError'
  }
}

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

const pngSize = (bytes: Buffer) => ({ width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) })

/** An SVG's proportions: its `viewBox`, which is what it is drawn to, else its size. */
const svgSize = (bytes: Buffer): { width: number; height: number } | undefined => {
  const root = /<svg\b[^>]*>/.exec(bytes.toString('utf8'))?.[0]
  if (!root) return undefined
  const attribute = (name: string) => new RegExp(`\\s${name}\\s*=\\s*["']([^"']*)["']`).exec(root)?.[1]
  const box = attribute('viewBox')?.trim().split(/[\s,]+/).map(Number)
  const [width, height] =
    box?.length === 4 ? [box[2], box[3]] : [attribute('width'), attribute('height')].map((size) => parseFloat(size ?? ''))
  return width > 0 && height > 0 ? { width, height } : undefined
}

/** What a logo's file is, from what is in it: never its name, which anyone chooses. */
export const readLogo = (bytes: Buffer): LogoFile & { image: LogoImage } => {
  if (bytes.length > MAX_BYTES) throw new LogoError(`A logo can be ${MAX_BYTES / 1024} KB at most. An SVG is usually a few.`)
  const isPng = bytes.length > 24 && bytes.subarray(0, 8).equals(PNG)
  const size = isPng ? pngSize(bytes) : svgSize(bytes)
  if (!size) {
    throw new LogoError('A logo is an SVG with a viewBox, or a PNG with a transparent background.')
  }
  const extension: Extension = isPng ? 'png' : 'svg'
  const digest = createHash('sha256').update(bytes).digest('hex').slice(0, 32)
  return { bytes: new Uint8Array(bytes), type: TYPES[extension], image: { file: `${digest}.${extension}`, ...size } }
}

export interface DeploymentBrand {
  /** Undefined where `brand.json` does not say. */
  name: Name | undefined
  logos: Logos
  files: Map<string, LogoFile>
}

const attempt = <T>(read: () => T): T | undefined => {
  try {
    return read()
  } catch (error) {
    if (['ENOENT', 'ENOTDIR'].includes((error as NodeJS.ErrnoException).code ?? '')) return undefined
    throw error
  }
}

interface Brands {
  services: () => string[]
  siteFile: (name: string) => Buffer | undefined
  serviceFile: (service: string, name: string) => Buffer | undefined
}

const foldersOf = (entries: Dirent[] | undefined): string[] =>
  (entries ?? []).filter((entry) => entry.isDirectory()).map((entry) => entry.name)

/**
 * The files of `brand/`, beside the `next.config` being built or, in a
 * distribution, two folders up from it: `apps/id` and `apps/monolith` alike.
 * Each path is written out so that Next finds what it could be and sends it
 * along with the build, as it does the policy (`@fairgarden/policy/deployment`).
 */
const here: Brands = {
  services: () =>
    foldersOf(attempt(() => readdirSync(path.join(process.cwd(), 'brand'), { withFileTypes: true }))),
  siteFile: (name) => attempt(() => readFileSync(path.join(process.cwd(), 'brand', name))),
  serviceFile: (service, name) => attempt(() => readFileSync(path.join(process.cwd(), 'brand', service, name))),
}
const distribution: Brands = {
  services: () =>
    foldersOf(attempt(() => readdirSync(path.join(process.cwd(), '..', '..', 'brand'), { withFileTypes: true }))),
  siteFile: (name) => attempt(() => readFileSync(path.join(process.cwd(), '..', '..', 'brand', name))),
  serviceFile: (service, name) =>
    attempt(() => readFileSync(path.join(process.cwd(), '..', '..', 'brand', service, name))),
}

let deployment: DeploymentBrand | undefined

/** The name and logos this deployment was built with. One that cannot be used fails the build, rather than be left out. */
export const deploymentBrand = (): DeploymentBrand => {
  // In development they are there to be changed.
  if (deployment && process.env.NODE_ENV === 'production') return deployment
  const files = new Map<string, LogoFile>()
  const logoFrom = (read: (name: string) => Buffer | undefined): Logo | undefined => {
    const [light, dark] = ['logo', 'logo-dark'].map((name) => {
      const bytes = read(`${name}.svg`) ?? read(`${name}.png`)
      if (!bytes) return undefined
      const { image, ...file } = readLogo(bytes)
      files.set(image.file, file)
      return image
    })
    return light && { light, ...(dark ? { dark } : {}) }
  }
  const logosIn = ({ services, siteFile, serviceFile }: Brands): Logos => {
    const site = logoFrom(siteFile)
    const own = services().flatMap((service) => {
      const logo = logoFrom((name) => serviceFile(service, name))
      return logo ? [[service, logo] as const] : []
    })
    return { ...(site ? { site } : {}), ...(own.length > 0 ? { services: Object.fromEntries(own) } : {}) }
  }
  const nameIn = ({ siteFile }: Brands): Name | undefined => {
    const bytes = siteFile('brand.json')
    if (!bytes) return undefined
    return parseName((JSON.parse(bytes.toString('utf8')) as { name?: unknown }).name, 'brand/brand.json')
  }
  const beside = logosIn(here)
  deployment = {
    name: nameIn(here) ?? nameIn(distribution),
    logos: beside.site || beside.services ? beside : logosIn(distribution),
    files,
  }
  return deployment
}
