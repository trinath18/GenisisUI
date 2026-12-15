import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Icon } from './icons'

/**
 * A screen's dark title bar. What the screen is for is not a line under the bar any more (P18) but an info button at its right end: hover shows it,
 * a click (or Enter) opens it under the button until a click elsewhere or Escape.
 */
export function ScreenTitle({ id, title, info }: { id?: string; title: ReactNode; info?: string }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const infoId = useId()
  useEffect(() => {
    if (!open) return
    const away = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false)
    const escape = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', away)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('mousedown', away)
      document.removeEventListener('keydown', escape)
    }
  }, [open])
  return (
    <header className="screen-head">
      <h2 id={id}>{title}</h2>
      {info && (
        <div className="screen-info" ref={box}>
          <button
            type="button"
            className="screen-info-button"
            aria-label="About this screen"
            aria-expanded={open}
            aria-controls={open ? infoId : undefined}
            title={info}
            onClick={() => setOpen((o) => !o)}
          >
            <Icon name="info" size={18} />
          </button>
          {open && (
            <p id={infoId} className="screen-info-text" role="note">
              {info}
            </p>
          )}
        </div>
      )}
    </header>
  )
}

/** Standard screen frame: heading and the card container the case screens share. */
export function PageShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const headingId = useId()
  return (
    <section className="registration case-reg screen" aria-labelledby={headingId}>
      <ScreenTitle id={headingId} title={title} info={subtitle} />
      {children}
    </section>
  )
}

/**
 * Case Tracking's search layout: the main criteria, the actions and the results on the left, and the other criteria in a sticky panel on the right (stacked under the results
 * on a narrow screen). The panel keeps every criterion on the page, so nothing is hidden; it only stops them pushing the results down.
 */
export function SearchLayout({ panel, panelTitle = 'More filters', children }: { panel: ReactNode; panelTitle?: string; children: ReactNode }) {
  return (
    <div className="ct-layout ws-layout">
      <div className="ct-content">{children}</div>
      <fieldset className="ct-filters">
        <legend>{panelTitle}</legend>
        {panel}
      </fieldset>
    </div>
  )
}

/** Sticky command bar (VB6 command-button frame). Children are the buttons; use <span className="spacer" /> to split groups. */
export function ActionBar({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="actions cr-actions" role="toolbar" aria-label={label}>
      {children}
    </div>
  )
}

/** Small read-only counter (VB6 "Records" / "Total Amt" labels). */
export function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <span className="stat">
      <span className="stat-label">{label}</span>
      <strong className="stat-value">{value}</strong>
    </span>
  )
}
