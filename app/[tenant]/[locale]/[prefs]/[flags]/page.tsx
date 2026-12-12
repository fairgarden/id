import { Button } from '@fairgarden/design/actions/button'
import { Link } from '@fairgarden/id/lib/link'
import { Note, Panel, Stack } from '@fairgarden/id/lib/ui/Panel'
import { Locale } from './_locales'

const name = process.env.FG_ID_NAME ?? 'FairGarden'

// Prerendered for every locale and theme; the name is read at build time.
export default function Home() {
  return (
    <Panel
      eyebrow={name}
      title={<Locale.HomeTitle />}
      lede={<Locale.HomeLede name={name} />}
    >
      <Stack row>
        <Button variant="solid" size="lg" render={<Link href="/account" />} nativeButton={false}>
          <Locale.ManageAccount />
        </Button>
      </Stack>
      <Note>
        <Locale.HomeNote />
      </Note>
    </Panel>
  )
}
