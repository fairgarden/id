'use client'

import { Button } from '@fairgarden/design/actions/button'
import { useMaking, type Pick } from '@fairgarden/id/lib/client/making'
import { Link } from '@fairgarden/id/lib/link'
import { MOST_AT_A_TIME } from '@fairgarden/id/lib/tag/size'
import { Stack } from '@fairgarden/id/lib/ui/Page'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleChecks } from './_locales'

/**
 * On to a name tag for somebody who was just checked: they are picked there
 * already, beside whoever else is. With as many picked as tags are made for at
 * a time, that is said, and the way there is for those.
 */
export function MakeTag({ of }: { of: Pick }) {
  const [{ people }, change] = useMaking()
  if (people.length >= MOST_AT_A_TIME && !people.some(({ username }) => username === of.username)) {
    return (
      <Stack tight>
        <p>
          <LocaleChecks.TooManyPicked count={people.length} />
        </p>
        <div>
          <Button size="sm" render={<Link href="/tags" />} nativeButton={false}>
            <Locale.NameTags />
          </Button>
        </div>
      </Stack>
    )
  }
  return (
    <Button size="sm" render={<Link href="/tags" />} nativeButton={false} onClick={() => change((before) => ({ ...before, people: [...before.people, of] }))}>
      <LocaleChecks.MakeTag />
    </Button>
  )
}
