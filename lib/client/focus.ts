/** How long what the keyboard was on may still be leaving: a dialog closing, a row on its way out. */
const SETTLING = 600

let last = 0

/**
 * Put the keyboard on what `find` finds, where a change to the page has taken
 * away what it was on: it would start from the top again. Not where it is on
 * something else by then, nor once they have done the next thing.
 */
export const focusOnceGone = (find: () => HTMLElement | null | undefined): void => {
  const until = performance.now() + SETTLING
  const mine = (last += 1)
  const look = () => {
    if (mine !== last) return
    const { activeElement, body } = document
    if (activeElement === null || activeElement === body) find()?.focus()
    if (performance.now() < until) requestAnimationFrame(look)
  }
  requestAnimationFrame(look)
}
