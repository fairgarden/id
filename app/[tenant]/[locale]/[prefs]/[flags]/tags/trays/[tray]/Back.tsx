import { Link as TextLink } from '@fairgarden/design/actions/link'
import { Link } from '@fairgarden/id/lib/link'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleTagsTrays as LocaleTray } from './_locales'

/** From a tray to the name `tags` that somebody came from, or their page to `print`; to all of them where there are none in the path. */
export function Back({ tags, print = false }: { tags?: string; print?: boolean }) {
  return (
    <p>
      {tags ? (
        <TextLink render={<Link href={`/tags/${tags}${print ? '/print' : ''}`} />}>
          <LocaleTray.BackToTags />
        </TextLink>
      ) : (
        <TextLink render={<Link href="/tags" />}>
          <Locale.NameTags />
        </TextLink>
      )}
    </p>
  )
}
