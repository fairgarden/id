'use client'

import { useState, type ReactNode } from 'react'
import { Button } from '@fairgarden/design/actions/button'
import {
  AlertDialog,
  AlertDialogActions,
  AlertDialogBody,
  AlertDialogCancel,
  AlertDialogDescription,
  AlertDialogPopup,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@fairgarden/design/overlays/alert-dialog'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'

/**
 * The button that takes something away for good, and the question before it
 * does. It stays open while that is under way, and closes whether or not it
 * worked: what went wrong is for `onRemove` to say, on the page.
 */
export function RemoveDialog({
  children,
  title,
  note,
  choice,
  remove,
  removing,
  keep,
  variant = 'text',
  disabled,
  onRemove,
}: {
  /** The button's words. */
  children: ReactNode
  title: ReactNode
  /** What becomes of it, in a sentence. */
  note: ReactNode
  /** Something to decide with it. */
  choice?: ReactNode
  remove: ReactNode
  removing: ReactNode
  keep: ReactNode
  /** Small text beside other things to do, or outlined where it is what there is to do. */
  variant?: 'text' | 'outline'
  disabled?: boolean
  onRemove: () => Promise<void>
}) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  return (
    <AlertDialog open={open} onOpenChange={(next) => !busy && setOpen(next)}>
      <AlertDialogTrigger variant={variant} size={variant === 'text' ? 'sm' : undefined} destructive disabled={disabled}>
        {children}
      </AlertDialogTrigger>
      <AlertDialogPopup status="danger" statusLabel={<Locale.StatusWarning />}>
        <AlertDialogBody>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{note}</AlertDialogDescription>
          {choice}
        </AlertDialogBody>
        <AlertDialogActions>
          <Button
            variant="solid"
            destructive
            aria-busy={busy || undefined}
            onClick={async () => {
              setBusy(true)
              await onRemove()
              setBusy(false)
              setOpen(false)
            }}
          >
            {busy ? removing : remove}
          </Button>
          <AlertDialogCancel disabled={busy}>{keep}</AlertDialogCancel>
        </AlertDialogActions>
      </AlertDialogPopup>
    </AlertDialog>
  )
}
