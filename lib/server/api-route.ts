import type { IncomingMessage, ServerResponse } from 'node:http'
import type Provider from 'oidc-provider'
import type * as z from 'zod'
import type { LanguageTag } from '@fairgarden/id/lib/languages'
import type { Service } from './config.ts'
import type { AuthorizationInput } from './policy.ts'
import type { Site } from './site.ts'

/**
 * One operation of the REST API: enough to serve it, to list it in API
 * discovery, and to describe it in the OpenAPI document.
 */

export interface RouteContext {
  request: Request
  /** Placeholders from the path: `name`, for `{name}`. */
  params: Record<string, string>
  /** The language to name things in: the page's, which asks with `Accept-Language`. */
  locale: LanguageTag
  /** The site the request is for: its tenant is the only one whose rows it may reach. */
  site: Site
  /** The services that sign in with that site. */
  services: Service[]
  /** That site's provider. */
  provider: Provider
  /** The request, as oidc-provider reads it. */
  oidc: { req: IncomingMessage; res: ServerResponse }
}

export type RouteResult =
  | {
      status: number
      body: unknown
      /** `Set-Cookie` headers, for what the browser should go by from here on. */
      cookies?: string[]
    }
  | {
      /** A file to keep, rather than an object. */
      file: Uint8Array
      contentType: string
      /** What to call it, where it is saved. */
      filename: string
    }
  | { redirect: string }

export interface RouteDefinition<Body extends z.ZodType> {
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  /** Below `/apis/<group>/<version>/`, as `<resource>[/{name}[/<subresource>]]`. */
  path: string
  /** The Kubernetes verb, for discovery and for policy. */
  verb: AuthorizationInput['verb']
  operationId: string
  summary: string
  description?: string
  /** How the caller is identified, for the OpenAPI document. */
  security: 'session' | 'interaction' | 'operator' | 'service' | 'none'
  body?: Body
  contentTypes?: string[]
  /** What it answers: an object of this shape, or a file of this type. */
  responses: Record<number, { description: string; schema?: z.ZodType; contentType?: string }>
  handle(context: RouteContext, body: z.infer<Body>): Promise<RouteResult>
}

// Handlers are checked where they are defined; the table only needs the shape.
export type Route = RouteDefinition<any>

export const defineRoute = <Body extends z.ZodType = z.ZodUndefined>(
  route: RouteDefinition<Body>
): Route => route
