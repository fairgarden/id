/**
 * How a site presents itself: its name, and its logo if it has one. What the
 * pages are given to draw it with, so kept free of anything server-only.
 */
export interface Brand {
  name: string
  logo: Logo | null
}

/** One picture of a logo, at its own size: it is drawn at whatever height there is. */
export interface LogoImage {
  /** Its name below `/brand/`, which is its digest, so what it holds never changes. */
  file: string
  width: number
  height: number
}

export interface Logo {
  light: LogoImage
  /** For dark pages, where the light one does not do. */
  dark?: LogoImage
}

/**
 * A site's logos. A service — named by its client ID, or `id` for this one —
 * shows the site's unless it has one of its own.
 */
export interface Logos {
  site?: Logo
  services?: Record<string, Logo>
}

/**
 * Whether a logo is a mark, which the name goes beside: up to twice as wide
 * as it is tall. A wider one has the name in it.
 */
export const isMark = ({ width, height }: { width: number; height: number }): boolean => width / height <= 2

/** The path a logo's file is served at, before any mount. */
export const logoPath = (image: LogoImage): string => `/brand/${image.file}`
