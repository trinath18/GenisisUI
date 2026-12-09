import { useState } from 'react'
import { ask } from '../../lib/notifyStore'
import { asksToIncrease, isLimitChange, limitText } from './limitEditRules'

interface Props {
  slot: number
  benefit: string
  limit: string | null
  actual: number
  editable: boolean
  onChange: (edit: { slot: number; text: string; payMember: boolean }) => void
}

/**
 * The Limit cell of the worksheet grid (FGrid_Click on column 4): a box the user types a limit into. Leaving the box or pressing Enter sends what was typed; an empty box changes nothing,
 * Escape puts the limit back. For an amount on a row with nothing invoiced the desktop's question "Increase Approval Limit" is asked first.
 */
export function LimitCell({ slot, benefit, limit, actual, editable, onChange }: Props) {
  const [value, setValue] = useState(limit ?? '')
  // The server's answer can change the limit (formatted, or the grid worked out again): the box then shows it.
  const [shown, setShown] = useState(limit)
  if (shown !== limit) {
    setShown(limit)
    setValue(limit ?? '')
  }
  if (!editable) return <>{limitText(limit)}</>

  async function commit(typed: string) {
    if (!isLimitChange(typed, limit)) return setValue(limit ?? '')
    const payMember = asksToIncrease(typed, actual) ? await ask(`Increase Approval Limit - ${benefit}?`) : false
    onChange({ slot, text: typed.trim(), payMember })
  }

  return (
    <input
      className="limit-input"
      aria-label={`Limit of ${benefit}`}
      value={value}
      maxLength={15}
      placeholder="-"
      onChange={(e) => setValue(e.target.value)}
      onBlur={(e) => void commit(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault()
          e.currentTarget.blur()
        } else if (e.key === 'Escape') {
          setValue(limit ?? '')
        }
      }}
    />
  )
}
