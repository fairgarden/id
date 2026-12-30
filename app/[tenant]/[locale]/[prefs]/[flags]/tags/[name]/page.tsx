import { BatchPage } from './Batch'

/**
 * Name tags that were made at once. Its name is in the route, unlike that of
 * a request to check a detail, which is one page for all of them: the way to
 * the page that prints without JavaScript has it, and there are few of these.
 */
export default async function Page({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params
  return <BatchPage name={name} />
}
