import type { CSSProperties, ReactNode } from 'react'

/**
 * Layout pieces for the membership screens laid out like the desktop forms (frmNewMBMEnquiry, frmNewMBMAdjustment): a band per desktop frame,
 * columns of fields with the label beside the box, two fields on one line where the desktop had them, and a command bar at the bottom.
 * Inside a `.dk` container the app's ordinary `form-field` labels sit beside their boxes too, so editable fields use the same layout.
 */

/** Columns of fields; `template` overrides the equal columns (e.g. `2fr 1fr 1fr` where the desktop's first column held two fields a line). */
export function Cols({ count = 3, template, children, className }: { count?: number; template?: string; children: ReactNode; className?: string }) {
  const style = { '--dk-cols': count, ...(template ? { '--dk-template': template } : {}) } as CSSProperties
  return (
    <div className={`dk-cols${template ? ' templated' : ''}${className ? ` ${className}` : ''}`} style={style}>
      {children}
    </div>
  )
}

export function Col({ children, span }: { children: ReactNode; span?: 2 }) {
  return <div className={span === 2 ? 'dk-col dk-span-2' : 'dk-col'}>{children}</div>
}

/** Two fields on one desktop line (Sex / TakeOver, EffDate / ExpDate). */
export function Pair({ children }: { children: ReactNode }) {
  return <div className="dk-pair">{children}</div>
}

interface ReadOnlyProps {
  label: string
  value: string
  /** Right-aligned (amounts). */
  num?: boolean
  /** Highlighted like the desktop's yellow limit boxes. */
  flag?: boolean
  /** A multi-line box with the label above it (Allergic, Warranty, Remarks). */
  rows?: number
}

/** A read-only desktop box with its label. */
export function ReadOnly({ label, value, num, flag, rows }: ReadOnlyProps) {
  const cls = ['ro', num ? 'num' : '', flag ? 'flag' : ''].filter(Boolean).join(' ')
  return (
    <label className={rows ? 'form-field stack' : 'form-field'}>
      <span title={label}>{label}</span>
      {rows ? <textarea className={cls} readOnly rows={rows} value={value} /> : <input className={cls} readOnly value={value} title={value || undefined} />}
    </label>
  )
}
