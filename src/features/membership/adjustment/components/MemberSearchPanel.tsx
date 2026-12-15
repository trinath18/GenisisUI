import { useState } from 'react'
import { Button } from '../../../../components/Button'
import { MemberSearchDialog } from '../../../../pages/case/CaseRegistrationDialogs'

interface MemberSearchPanelProps {
  /** The membership shown below. */
  currentNumber: string | null
  onOpen: (membershipNo: string) => void
}

/**
 * Membership No box, Go and Search. There is no Pre / Next here (P15): Adjustment works on one chosen member. Search opens the same Search For Member
 * window as Case Registration (desktop frmSearchMBM).
 */
export function MemberSearchPanel({ currentNumber, onOpen }: MemberSearchPanelProps) {
  const [numberInput, setNumberInput] = useState(currentNumber ?? '')
  const [searchOpen, setSearchOpen] = useState(false)
  // Go on a number without its "*" suffix opens the latest record: the box then shows the number opened.
  const [shown, setShown] = useState(currentNumber)
  if (shown !== currentNumber) {
    setShown(currentNumber)
    if (currentNumber) setNumberInput(currentNumber)
  }

  function open(membershipNo: string) {
    setNumberInput(membershipNo)
    setSearchOpen(false)
    onOpen(membershipNo)
  }

  return (
    <>
      <div className="dk-band">
        <label className="form-field">
          <span>Mem Num.</span>
          <input
            value={numberInput}
            onChange={(e) => setNumberInput(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === 'Enter' && numberInput.trim() && open(numberInput.trim())}
          />
        </label>
        <div className="dk-group">
          <Button variant="primary" disabled={!numberInput.trim()} onClick={() => open(numberInput.trim())}>
            Go
          </Button>
          <Button variant="ghost" onClick={() => setSearchOpen(true)}>
            Search
          </Button>
        </div>
      </div>
      {searchOpen && <MemberSearchDialog searchUrl="/api/membership/adjustment/search" onPick={open} onClose={() => setSearchOpen(false)} />}
    </>
  )
}
