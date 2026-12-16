import { useEffect, useRef, useState } from 'react'

// ---- Panel zoom: Ctrl + / Ctrl - / Ctrl 0 (and Ctrl + mouse wheel) make the text of one panel larger or smaller instead of the whole browser page:
// the menu when the pointer or the keyboard focus is in it, otherwise the page. Each panel keeps its own size, so the menu stays as it is while the page
// is enlarged, and the other way round.

export type ZoomPanel = 'menu' | 'page'
export type PanelZoom = Record<ZoomPanel, number>

/** The sizes Ctrl + and Ctrl - step through. */
export const ZOOM_STEPS = [0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2]

const zoomKey = 'genisis.zoom'

/** The next size up (direction 1) or down (-1) from `current`; 0 goes back to 100%. */
export function stepZoom(current: number, direction: 1 | -1 | 0): number {
  if (direction === 0) return 1
  if (direction > 0) return ZOOM_STEPS.find((s) => s > current + 0.001) ?? ZOOM_STEPS[ZOOM_STEPS.length - 1]
  return [...ZOOM_STEPS].reverse().find((s) => s < current - 0.001) ?? ZOOM_STEPS[0]
}

/** What a key press does to the zoom: 1 larger, -1 smaller, 0 reset, null not a zoom key. */
export function zoomDirection(e: Pick<KeyboardEvent, 'ctrlKey' | 'metaKey' | 'altKey' | 'key' | 'code'>): 1 | -1 | 0 | null {
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return null
  if (e.key === '+' || e.key === '=' || e.code === 'NumpadAdd') return 1
  if (e.key === '-' || e.key === '_' || e.code === 'NumpadSubtract') return -1
  if (e.key === '0' || e.code === 'Numpad0') return 0
  return null
}

function loadZoom(): PanelZoom {
  try {
    const saved = JSON.parse(localStorage.getItem(zoomKey) ?? '{}') as Partial<PanelZoom>
    const ok = (n: unknown) => (typeof n === 'number' && n >= ZOOM_STEPS[0] && n <= ZOOM_STEPS[ZOOM_STEPS.length - 1] ? n : 1)
    return { menu: ok(saved.menu), page: ok(saved.page) }
  } catch {
    return { menu: 1, page: 1 }
  }
}

/** The zoom of each panel, changed by Ctrl +/-/0 and Ctrl + wheel over `menu` (the menu panel) or anywhere else (the page). */
export function usePanelZoom(menu: React.RefObject<HTMLElement | null>) {
  const [zoom, setZoom] = useState<PanelZoom>(loadZoom)
  const pointerInMenu = useRef(false)

  const change = (panel: ZoomPanel, direction: 1 | -1 | 0) =>
    setZoom((z) => {
      const next = { ...z, [panel]: stepZoom(z[panel], direction) }
      try {
        localStorage.setItem(zoomKey, JSON.stringify(next))
      } catch {
        // storage unavailable: the size lasts for this visit
      }
      return next
    })

  useEffect(() => {
    const inMenu = (target: EventTarget | null) => !!menu.current && target instanceof Node && menu.current.contains(target)
    const panelFor = (target: EventTarget | null): ZoomPanel => (pointerInMenu.current || inMenu(target) || inMenu(document.activeElement) ? 'menu' : 'page')
    const onMove = (e: PointerEvent) => (pointerInMenu.current = inMenu(e.target))
    const onKey = (e: KeyboardEvent) => {
      const direction = zoomDirection(e)
      if (direction === null) return
      e.preventDefault()
      change(panelFor(e.target), direction)
    }
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey || e.deltaY === 0) return
      e.preventDefault()
      change(inMenu(e.target) ? 'menu' : 'page', e.deltaY < 0 ? 1 : -1)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('wheel', onWheel)
    }
    // `change` only uses setZoom, which never changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menu])

  return { zoom, change, reset: (panel: ZoomPanel) => change(panel, 0) }
}

// ---- Page Up / Page Down: move the screen shown up or down by a screenful, wherever the keyboard focus is (a box, a button), except where the key has its own
// use: a multi-line text box, a drop-down list, or an open dialog.

/** What a key press does to the screen: 1 a screenful down, -1 up, null not a paging key. */
export function pageDirection(e: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey'>): 1 | -1 | null {
  if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return null
  if (e.key === 'PageDown') return 1
  if (e.key === 'PageUp') return -1
  return null
}

/** Whether the key belongs to the element that has it rather than to the screen. */
export function keepsPagingKeys(el: Element | null): boolean {
  return !!el?.closest('textarea, select, [role="listbox"], [role="dialog"], .modal')
}

/** Page Up / Page Down scroll the screen shown inside `root` (its tab panel). */
export function usePageKeys(root: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const direction = pageDirection(e)
      if (direction === null || e.defaultPrevented || keepsPagingKeys(e.target instanceof Element ? e.target : null)) return
      if (document.querySelector('.modal-overlay')) return
      const panel = root.current?.querySelector<HTMLElement>('.tab-panel:not([hidden])')
      if (!panel) return
      e.preventDefault()
      panel.scrollBy({ top: direction * Math.max(40, panel.clientHeight - 40) })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [root])
}

// ---- Menu fit: the menu's top level (Main Menu and every group, closed) always fits the height it has. When the chosen menu size would not fit (a short window,
// a large browser zoom, a large Menu %), the menu is drawn smaller, as Ctrl - would, instead of hiding part of its list behind a scroll bar. An opened group may
// still scroll; Main Menu stays pinned at the top to close them all.

/** The smallest the menu is drawn to make it fit; below this it scrolls instead. */
export const MENU_FIT_FLOOR = 0.5

/**
 * The size to draw the menu at: the `chosen` size, or smaller when `natural` (the height of the top-level list at size 1, CSS px) would not fit in `available`
 * (the height the menu has, CSS px), but never smaller than `floor` (or the chosen size, when that is smaller still).
 */
export function fitZoom(chosen: number, available: number, natural: number, floor = MENU_FIT_FLOOR): number {
  if (!(available > 0) || !(natural > 0)) return chosen
  const fits = Math.floor((available / natural) * 100) / 100
  return Math.min(chosen, Math.max(fits, Math.min(floor, chosen)))
}

/** The height of the menu's top level, closed, at size 1: Main Menu and the head of every group, with their margins and the menu's padding. */
function naturalMenuHeight(menu: HTMLElement, drawn: number): number {
  const px = (v: string) => parseFloat(v) || 0
  const style = getComputedStyle(menu)
  let height = px(style.paddingTop) + px(style.paddingBottom)
  for (const child of Array.from(menu.children)) {
    const row = child.classList.contains('menu-group') ? child.firstElementChild : child
    if (!(row instanceof HTMLElement)) continue
    const s = getComputedStyle(row)
    height += row.getBoundingClientRect().height / drawn + px(s.marginTop) + px(s.marginBottom)
  }
  return height
}

/** The size the menu is drawn at: `chosen`, made smaller when its top level would not fit the menu's height. Measured again when the menu or window resizes. */
export function useMenuFit(menu: React.RefObject<HTMLElement | null>, chosen: number, shown: boolean, rows: number): number {
  const [fit, setFit] = useState<{ chosen: number; drawn: number } | null>(null)
  const drawn = fit && fit.chosen === chosen ? fit.drawn : chosen
  const drawnRef = useRef(drawn)
  useEffect(() => {
    drawnRef.current = drawn
  })

  useEffect(() => {
    const el = menu.current
    if (!el || !shown) return
    const measure = () => {
      const available = el.getBoundingClientRect().height
      const natural = naturalMenuHeight(el, drawnRef.current)
      const next = fitZoom(chosen, available, natural)
      if (Math.abs(next - drawnRef.current) > 0.005) setFit({ chosen, drawn: next })
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [menu, chosen, shown, rows])

  return drawn
}

// ---- Idle return: after a while without any key press, click, touch or scroll, the application goes back to its Home page.

/** Ten minutes. */
export const IDLE_MS = 10 * 60 * 1000

/** Calls `onIdle` once the user has done nothing for `ms` (while `active`); any activity starts the wait again. */
export function useIdle(onIdle: () => void, active: boolean, ms = IDLE_MS) {
  const callback = useRef(onIdle)
  useEffect(() => {
    callback.current = onIdle
  })
  useEffect(() => {
    if (!active) return
    let timer = window.setTimeout(() => callback.current(), ms)
    const restart = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => callback.current(), ms)
    }
    const events = ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'] as const
    for (const e of events) window.addEventListener(e, restart, { passive: true, capture: true })
    return () => {
      window.clearTimeout(timer)
      for (const e of events) window.removeEventListener(e, restart, { capture: true })
    }
  }, [active, ms])
}
