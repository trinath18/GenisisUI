import { useEffect } from 'react'

// Click and drag to move a panel (Mr. Paul: "can we use mouse click in addition to scroll bars to move the frame"): press on an empty part of a
// page, panel or table and drag; whatever scrolls under the pointer follows the mouse, sideways and up/down. Controls keep their own mouse use.

/** Elements a press on starts their own action (typing, choosing, clicking), so it never starts a drag. */
export const NO_DRAG =
  'input, textarea, select, option, button, a, label, summary, [contenteditable=""], [contenteditable="true"], [role="tab"], [role="slider"], .no-drag'

/** Pixels the mouse must move before a press becomes a drag, so an ordinary click (selecting a row) stays a click. */
export const DRAG_THRESHOLD = 5

/** Whether a box with this overflow style and these sizes can scroll along one axis. */
export function canScroll(overflow: string, scrollSize: number, clientSize: number): boolean {
  return (overflow === 'auto' || overflow === 'scroll' || overflow === 'overlay') && scrollSize > clientSize + 1
}

/** The nearest box from `start` up to `root` that scrolls along the axis, or null. */
function scroller(start: Element | null, root: HTMLElement, axis: 'x' | 'y'): HTMLElement | null {
  for (let el = start as HTMLElement | null; el; el = el.parentElement) {
    const style = getComputedStyle(el)
    const ok = axis === 'x' ? canScroll(style.overflowX, el.scrollWidth, el.clientWidth) : canScroll(style.overflowY, el.scrollHeight, el.clientHeight)
    if (ok) return el
    if (el === root) break
  }
  return null
}

/** Turns on click-and-drag scrolling inside the element (the page area of the shell). */
export function useDragScroll(root: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    // The page area is looked up at each press: the shell may draw it after this runs (it first sends a stray address to Home).
    let start: { x: number; y: number; sx: HTMLElement | null; sy: HTMLElement | null; left: number; top: number } | null = null
    let dragging = false

    const down = (e: PointerEvent) => {
      if (e.button !== 0 || e.pointerType !== 'mouse' || e.ctrlKey || e.shiftKey || e.altKey || e.metaKey) return
      const area = root.current
      const target = e.target as Element
      if (!area || !area.contains(target) || target.closest(NO_DRAG)) return
      const sx = scroller(target, area, 'x')
      const sy = scroller(target, area, 'y')
      if (!sx && !sy) return
      start = { x: e.clientX, y: e.clientY, sx, sy, left: sx?.scrollLeft ?? 0, top: sy?.scrollTop ?? 0 }
      dragging = false
    }
    const move = (e: PointerEvent) => {
      if (!start) return
      const dx = e.clientX - start.x
      const dy = e.clientY - start.y
      if (!dragging) {
        if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return
        dragging = true
        document.body.classList.add('drag-scrolling')
        window.getSelection()?.removeAllRanges()
      }
      e.preventDefault()
      if (start.sx) start.sx.scrollLeft = start.left - dx
      if (start.sy) start.sy.scrollTop = start.top - dy
    }
    const up = () => {
      if (dragging) {
        // The click that ends a drag must not also select the row under the mouse.
        const swallow = (c: MouseEvent) => {
          c.stopPropagation()
          c.preventDefault()
        }
        window.addEventListener('click', swallow, { capture: true, once: true })
        setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0)
        document.body.classList.remove('drag-scrolling')
      }
      start = null
      dragging = false
    }
    window.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move, { passive: false })
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      document.body.classList.remove('drag-scrolling')
    }
  }, [root])
}
