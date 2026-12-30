'use client'

import type { ReactNode } from 'react'
import { Form } from '@fairgarden/design/forms/form'
import { useHref } from '@fairgarden/id/lib/link'

/** What a form has with it that nobody fills in. */
type Hidden = Readonly<Record<string, string | undefined>>

/**
 * A form that the browser sends by itself, to one of the routes beside these
 * pages: see `lib/server/position-form.ts`. `plain` is one with a button and
 * nothing to fill in, as wide as that. `errors` is what was wrong with a field
 * as it was sent before, by the name of that.
 */
export function SendForm({ to, hidden = {}, plain = false, errors, children }: { to: string; hidden?: Hidden; plain?: boolean; errors?: Record<string, string>; children: ReactNode }) {
  const action = useHref()(to)
  const all = (
    <>
      {Object.entries(hidden).map(([name, value]) => (value === undefined ? null : <input key={name} type="hidden" name={name} value={value} />))}
      {children}
    </>
  )
  if (plain) {
    return (
      <form method="post" action={action}>
        {all}
      </form>
    )
  }
  return (
    <Form method="post" action={action} errors={errors}>
      {all}
    </Form>
  )
}
