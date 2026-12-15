import { useState } from 'react'
import { FormField } from '../../../../components/common/FormField'
import { formatMoney } from '../../../../lib/format'
import { Col, Cols, ReadOnly } from '../../components/DesktopForm'
import { CoveredAction, EndorsementType, Messages, MALE_SALUTATION, OPTIONS, SALUTATIONS, editsPrincipal } from '../constants'
import { text } from '../memberForm'
import type { FormRow, FormValue, Option } from '../types'
import { Button } from '../../../../components/Button'

interface SupplementaryTabProps {
  covered: FormRow[]
  endorsementType: string
  editing: boolean
  busy: boolean
  relationships: Option[]
  /** The supplementary being added or edited, or null. */
  person: FormRow | null
  /** Index in <c>covered</c> of the supplementary being edited; null while adding. */
  personIndex: number | null
  onPersonChange: (person: FormRow) => void
  onPersonBlur: (person: FormRow) => void
  onEdit: (index: number) => void
  onMark: (index: number, action: string | null) => void
  onRemoveNew: (index: number) => void
  onAdd: () => void
  onUpdate: () => void
  onClear: () => void
}

/** A form date (yyyy-mm-dd) or API date as the desktop shows it, dd/mm/yyyy. */
const showDate = (value: FormValue | undefined) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(text(value ?? null))
  return m ? `${m[3]}/${m[2]}/${m[1]}` : text(value ?? null)
}

const statusLabel = (person: FormRow) =>
  person.action === CoveredAction.Remove ? 'to delete' : person.action === CoveredAction.Cancel ? 'to cancel' : text(person.status)

/**
 * Supplementary tab, laid out as on the desktop: the supplementary's fields in four columns with Add / Remove / Update / Clear / Cancel beside them,
 * and the covered persons under them. Picking a person shows it; under Amendment or Plan Change it opens it for editing.
 */
export function SupplementaryTab(props: SupplementaryTabProps) {
  const { covered, endorsementType: type, editing, busy, person, personIndex } = props
  const editPrincipal = editing && editsPrincipal(type)
  const [viewIndex, setViewIndex] = useState<number | null>(covered.length > 0 ? 0 : null)
  const selectedIndex = personIndex ?? (person ? null : viewIndex)
  const shown: FormRow | null = person ?? (viewIndex !== null ? (covered[viewIndex] ?? null) : null)
  const adding = person !== null && personIndex === null
  const open = person !== null && editing && (type === EndorsementType.AddSupplementary || !adding)
  const selected = selectedIndex !== null ? covered[selectedIndex] : null

  const confirmMark = (index: number, row: FormRow, action: string) =>
    window.confirm(Messages.confirm) && props.onMark(index, row.action === action ? null : action)

  function pick(index: number) {
    setViewIndex(index)
    if (editPrincipal && covered[index].coverId) props.onEdit(index)
  }

  const set = (key: string, value: FormValue) => person && props.onPersonChange({ ...person, [key]: value })
  const field = (key: string, label: string, options: { type?: string; maxLength?: number; disabled?: boolean; num?: boolean } = {}) => (
    <FormField label={label}>
      <input
        type={open ? (options.type ?? 'text') : 'text'}
        className={open ? undefined : `ro${options.num ? ' num' : ''}`}
        readOnly={!open}
        value={open ? text(shown?.[key]) : options.type === 'date' ? showDate(shown?.[key]) : options.num ? formatMoney(shown?.[key]) : text(shown?.[key])}
        maxLength={options.maxLength}
        disabled={open && (options.disabled || busy)}
        onChange={(e) => set(key, e.target.value)}
        onBlur={key === 'dateOfBirth' || key === 'planCode' ? () => person && props.onPersonBlur(person) : undefined}
      />
    </FormField>
  )
  const select = (key: string, label: string, options: Option[], disabled = false) =>
    open ? (
      <FormField label={label}>
        <select value={text(shown?.[key])} disabled={disabled || busy} onChange={(e) => set(key, e.target.value)}>
          <option value="" />
          {options.map((o) => (
            <option key={o.code} value={o.code}>
              {o.code} - {o.name}
            </option>
          ))}
        </select>
      </FormField>
    ) : (
      <ReadOnly label={label} value={text(shown?.[key])} />
    )
  const area = (key: string, label: string) => (
    <FormField label={label} wide>
      <textarea rows={3} className={open ? undefined : 'ro'} readOnly={!open} value={text(shown?.[key])} disabled={open && busy} onChange={(e) => set(key, e.target.value)} />
    </FormField>
  )

  const canRemove = editing && type === EndorsementType.DeleteSupplementary && !!selected?.coverId
  const canCancel = editing && type === EndorsementType.CancelSupplementary && !!selected?.coverId
  const removesNew = selected?.action === CoveredAction.Add
  return (
    <>
      <div className="dk-with-side">
        <div>
          <Cols count={4}>
            <Col>
              {open ? (
                <FormField label="Salutation">
                  <select
                    value={text(person!.salutation)}
                    disabled={busy}
                    onChange={(e) => props.onPersonChange({ ...person!, salutation: e.target.value, sex: e.target.value === MALE_SALUTATION ? 'M' : 'F' })}
                  >
                    {SALUTATIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </FormField>
              ) : (
                <ReadOnly label="Salutation" value={text(shown?.salutation)} />
              )}
              {select('relationship', "R'Ship *", props.relationships)}
              {select('adultChild', 'Adult/Child', OPTIONS.adultChild, adding)}
              <ReadOnly label="Bal. Limit" value={formatMoney(shown?.availableLimit)} num />
              {field('rbAmount', 'R&B Amt', { type: 'number', num: true, disabled: adding })}
              {field('payorPremiumGross', 'Pay Prem Gross', { type: 'number', num: true, disabled: adding })}
              {field('payorMcoGross', 'Pay MCO Gross', { type: 'number', num: true })}
              {field('policyDisc', 'Policy Disc.', { type: 'number' })}
              {field('familyDiscountAmount', 'Pol. Disc. Amt', { type: 'number', num: true })}
              {field('loadingPremium', 'Loading Prem', { type: 'number', num: true })}
              {field('previousPlanCode', 'P. Pln Code', { maxLength: 25, disabled: adding })}
            </Col>
            <Col>
              {field('name', 'Name *', { maxLength: 100 })}
              {field('dateOfBirth', 'DOB *', { type: 'date', disabled: !adding && !editsPrincipal(type) })}
              {select('sex', 'Sex *', OPTIONS.sex)}
              <ReadOnly label="Supp Lmt" value={formatMoney(shown?.annualLimit)} num />
              {select('staffDiscount', 'Disc Req', OPTIONS.noYes, adding)}
              {field('payorPremiumNet', 'Pay Prem Net', { type: 'number', num: true })}
              {field('payorMcoNet', 'Pay MCO Net', { type: 'number', num: true })}
              {field('renewalDisc', 'Renewal Disc.', { type: 'number' })}
              {field('renewalDiscountAmount', 'Ren. Disc. Amt', { type: 'number', num: true })}
              {field('underwritingExcess', 'Und Excess', { type: 'number', num: true })}
              {field('previousInsurer', 'T/O Ins', { maxLength: 60, disabled: adding })}
            </Col>
            <Col>
              {field('planCode', 'PLN Code', { maxLength: 4, disabled: !adding })}
              {field('payorRemarks', 'Pay Remark', { maxLength: 60, disabled: adding })}
              {field('payorMemberNo', 'Pay MBM No', { maxLength: 8, disabled: adding })}
              {field('clientNo', 'Client No', { maxLength: 50, disabled: adding })}
              {field('premium', 'Premium', { type: 'number', num: true, disabled: adding })}
              {area('allergic', 'Allergic')}
            </Col>
            <Col>
              {field('icBcPp', 'IC Num *', { maxLength: 30 })}
              {field('effectiveDate', 'EffDate', { type: 'date', disabled: adding })}
              {field('expiryDate', 'ExpDate', { type: 'date', disabled: adding })}
              {field('payorSeqNo', 'Pay Seq', { maxLength: 2, disabled: adding })}
              {field('clientId', 'Client ID', { maxLength: 15, disabled: adding })}
              {field('claimNonPayFrom', 'Clm Non-Pay From', { type: 'date' })}
              {field('claimNonPayTo', 'Clm Non-Pay To', { type: 'date' })}
              {area('exclusion', 'Supplementary Warranty')}
            </Col>
          </Cols>
          <Cols count={3} className="dk-limits">
            <Col>
              {field('generalWaitingDays', 'General WP (days)', { type: 'number', disabled: adding })}
              {field('generalWaitingEnd', 'General WP End', { type: 'date', disabled: adding })}
            </Col>
            <Col>
              {field('preExistingWaitingDays', 'Pre-Ex WP (days)', { type: 'number', disabled: adding })}
              {field('preExistingWaitingEnd', 'Pre-Ex WP End', { type: 'date', disabled: adding })}
            </Col>
            <Col>
              {field('specificIllnessWaitingDays', 'Spec. Ill WP (days)', { type: 'number', disabled: adding })}
              {field('specificIllnessWaitingEnd', 'Spec. Ill WP End', { type: 'date', disabled: adding })}
            </Col>
          </Cols>
        </div>
        <div className="dk-side" role="group" aria-label="Supplementary commands">
          <Button variant="ghost" disabled={!open || !adding} onClick={props.onAdd}>
            Add
          </Button>
          <Button
            variant="ghost"
            disabled={selectedIndex === null || !(canRemove || removesNew)}
            onClick={() => selectedIndex !== null && (removesNew ? props.onRemoveNew(selectedIndex) : confirmMark(selectedIndex, selected!, CoveredAction.Remove))}
          >
            {selected?.action === CoveredAction.Remove ? 'Undo Remove' : 'Remove'}
          </Button>
          <Button variant="ghost" disabled={!open || adding} onClick={props.onUpdate}>
            Update
          </Button>
          <Button variant="ghost" disabled={!person} onClick={props.onClear}>
            Clear
          </Button>
          <Button variant="ghost" disabled={selectedIndex === null || !canCancel} onClick={() => selectedIndex !== null && confirmMark(selectedIndex, selected!, CoveredAction.Cancel)}>
            {selected?.action === CoveredAction.Cancel ? 'Undo Cancel' : 'Cancel'}
          </Button>
        </div>
      </div>

      {covered.length === 0 ? (
        <p className="muted">No supplementary members.</p>
      ) : (
        <div className="table-wrap">
          <table className="grid">
            <thead>
              <tr>
                <th>Name</th>
                <th>IC No.</th>
                <th>Birthdate</th>
                <th>Sex</th>
                <th>Adult/Child</th>
                <th>Relationship</th>
                <th>PlnCode</th>
                <th>Status</th>
                <th>ID</th>
                <th>EffDate</th>
                <th>ExpDate</th>
                <th className="num">Annual</th>
                <th className="num">Available</th>
                <th className="num">MCO</th>
                <th className="num">Premium</th>
              </tr>
            </thead>
            <tbody>
              {covered.map((row, index) => (
                <tr
                  key={row.coverId ? text(row.coverId) : `new-${text(row.icBcPp)}-${text(row.name)}`}
                  className={index === selectedIndex ? 'clickable selected' : 'clickable'}
                  tabIndex={0}
                  onClick={() => pick(index)}
                  onKeyDown={(e) => e.key === 'Enter' && pick(index)}
                >
                  <td>{text(row.name)}</td>
                  <td>{text(row.icBcPp)}</td>
                  <td>{showDate(row.dateOfBirth)}</td>
                  <td>{text(row.sex)}</td>
                  <td>{text(row.adultChild)}</td>
                  <td>{text(row.relationship)}</td>
                  <td>{text(row.planCode)}</td>
                  <td>{statusLabel(row)}</td>
                  <td>{text(row.coverId) || 'new'}</td>
                  <td>{showDate(row.effectiveDate)}</td>
                  <td>{showDate(row.expiryDate)}</td>
                  <td className="num">{formatMoney(row.annualLimit)}</td>
                  <td className="num">{formatMoney(row.availableLimit)}</td>
                  <td className="num">{formatMoney(row.mco)}</td>
                  <td className="num">{formatMoney(row.premium)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editPrincipal && <p className="muted">Pick a supplementary in the list to change it, then Update.</p>}
    </>
  )
}
