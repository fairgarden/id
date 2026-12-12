/**
 * The token from a verification link opened by someone not signed in, kept in
 * this tab until they are: signing in leaves the page, and comes back to the
 * account. It stays until the API has answered for it, since coming back may
 * move on to the page in another language before it does.
 */
const KEY = 'fg_id_verify_email'

export const keepToken = (token: string): void => {
  try {
    sessionStorage.setItem(KEY, token)
  } catch {
    // Storage is off: they can open the link again once signed in.
  }
}

export const keptToken = (): string | undefined => {
  try {
    return sessionStorage.getItem(KEY) ?? undefined
  } catch {
    return undefined
  }
}

export const dropToken = (): void => {
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    // Nothing was kept.
  }
}
