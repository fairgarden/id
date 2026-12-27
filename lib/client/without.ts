import { ApiFailure } from '@fairgarden/id/lib/client/api'
import type { useAccess } from '@fairgarden/id/lib/client/checking'

/** Why there is nothing to show: it can't be told now whether they may, it is for somebody else or their own, not before they verify their own address, or it is not there. */
export type Without = 'unknown' | 'refused' | 'unproven' | 'gone'

/** What a refusal means here, for the page to say; anything else is thrown on. */
export const withoutIt = (access: ReturnType<typeof useAccess>) => async (failure: unknown): Promise<{ without: Without }> => {
  const code = failure instanceof ApiFailure ? failure.code : 0
  const without = ({ 503: 'unknown', 403: 'refused', 404: 'gone' } as const)[code]
  if (!without) throw failure
  if (without === 'unknown') return { without }
  // Whoever can't yet is refused as somebody who may not, and is told why only here.
  const unproven = await access().then((may) => may.unproven, () => false)
  return { without: unproven ? 'unproven' : without }
}
