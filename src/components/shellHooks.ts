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

  return { zoom, reset: (panel: ZoomPanel) => change(panel, 0) }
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
