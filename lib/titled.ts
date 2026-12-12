import type { Metadata, ResolvingMetadata } from 'next'

/**
 * A page's title, for its tab and for history: `generateMetadata`, in a layout
 * beside a page that runs in the browser and so cannot say it itself. The root
 * layout puts the site's name after it, by a template that Next drops below
 * any title set on the way: it is passed on, for the pages under this one.
 */
export const titled =
  (message: { text: () => Promise<string> }) =>
  async (_: unknown, parent: ResolvingMetadata): Promise<Metadata> => {
    const title = await message.text()
    const template = (await parent).title?.template
    return { title: template ? { default: title, template } : title }
  }
