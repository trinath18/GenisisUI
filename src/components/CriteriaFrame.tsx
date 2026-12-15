import { useContext, useState } from 'react'
import type { ReactNode } from 'react'
import type { UseFormRegisterReturn } from 'react-hook-form'
import { Button } from './Button'
import { CheckField } from './Field'
import { CompactEmpty } from './criteriaContext'

/**
 * The Selection Criteria frame of the report screens (P19): every criterion in one compact grid; one label says what the small box beside a field means,
 * instead of "… is empty" on each; Hide / Show folds the criteria away while the SELECTION CRITERIA heading stays.
 */
export function CriteriaFrame({ children, legend = 'Selection Criteria' }: { children: ReactNode; legend?: string }) {
  const [open, setOpen] = useState(true)
  return (
    <fieldset className={`crit-frame${open ? '' : ' closed'}`}>
      <legend>{legend}</legend>
      <div className="crit-bar">
        <span className="crit-key">
          <span className="crit-key-box" aria-hidden="true" /> beside a field: list only the records where that field is empty
        </span>
        <Button variant="link" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? 'Hide criteria' : 'Show criteria'}
        </Button>
      </div>
      <CompactEmpty.Provider value={true}>
        <div className="crit-grid" hidden={!open}>
          {children}
        </div>
      </CompactEmpty.Provider>
    </fieldset>
  )
}

/**
 * A criterion and its "is empty" tick. In a CriteriaFrame the tick is a bare box beside the field (its name on hover and for screen readers);
 * elsewhere it keeps its "… is empty" label, as before.
 */
export function WithEmpty({ label, tick, children }: { label: string; tick?: UseFormRegisterReturn; children: ReactNode }) {
  const compact = useContext(CompactEmpty)
  if (!tick) return <>{children}</>
  if (!compact)
    return (
      <>
        {children}
        <CheckField label={`${label} is empty`} {...tick} />
      </>
    )
  return (
    <div className="crit">
      {children}
      <input type="checkbox" className="crit-empty" aria-label={`${label} is empty`} title={`${label} is empty`} {...tick} />
    </div>
  )
}
