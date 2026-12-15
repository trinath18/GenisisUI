// Membership Enquiry > Prin Detail and Supp, arranged as on the desktop (frmNewMBMEnquiry; Prin Detail follows the Principal Details tab of
// frmNewMBMAdjustment, which shows the same fields): read-only boxes with their labels beside them, in the desktop's columns.

import { useState } from 'react'
import { DataTable } from '../../../../components/DataTable'
import type { Column } from '../../../../components/DataTable'
import { val, amount } from '../../components/values'
import type { Row } from '../../../../lib/format'
import { Col, Cols, Pair, ReadOnly } from '../../components/DesktopForm'
import { policyYear } from '../policyYear'
import { planNotes } from '../memberAlerts'

export interface MemberDetail {
  principal: Row
  coveredPersons: Row[]
  plan: Row | null
  annualLimit: Row | null
  clinic: Row[]
  benefitLimits: Row[]
  /** The policy year of the latest case in this cover period (the member's own is nearly always blank). */
  casePolicyYear?: Row | null
}

const joined = (row: Row, ...keys: string[]) => keys.map((k) => val(row, k)).filter(Boolean).join('\n')

/** The MBMBnfLmt row (kidney, cancer, home nursing limits) of a cover ID; the principal's is 00. */
function benefitLimit(d: MemberDetail, coverId: string): Row | undefined {
  const ids = coverId === '00' ? ['00', '0', ''] : [coverId]
  return d.benefitLimits.find((b) => ids.includes(val(b, 'MBMCoveredID')))
}

/** The limit line under the fields: per-disability, the supplementary's own limit and balance, and the three benefit limits. */
function LimitRow({ d, annual, balance, coverId }: { d: MemberDetail; annual: string; balance: string; coverId: string }) {
  const b = benefitLimit(d, coverId)
  return (
    <Cols count={4} className="dk-limits">
      <Col>
        <ReadOnly label="Per-Disability" value={amount(d.annualLimit, 'DisabilityLmt')} num flag />
        <ReadOnly label={coverId === '00' ? 'Ann Lmt' : 'Supp Lmt'} value={annual} num flag />
        <ReadOnly label="Bal. Limit" value={balance} num flag />
      </Col>
      <Col>
        <ReadOnly label="Kidney Dialysis Ann" value={amount(b, 'MBMKidneyAnnLmt')} num flag />
        <ReadOnly label="Kidney Dialysis Bal" value={amount(b, 'MBMKidneyBalLmt')} num flag />
      </Col>
      <Col>
        <ReadOnly label="Cancer Treat. Ann" value={amount(b, 'MBMCancerAnnLmt')} num flag />
        <ReadOnly label="Cancer Treat. Bal" value={amount(b, 'MBMCancerBalLmt')} num flag />
      </Col>
      <Col>
        <ReadOnly label="Home Nursing Ann" value={amount(b, 'MBMHomeNCAnnLmt')} num flag />
        <ReadOnly label="Home Nursing Bal" value={amount(b, 'MBMHomeNCBalLmt')} num flag />
      </Col>
    </Cols>
  )
}

/** The plan's notes (message prompt and special note: cover ages, BTBG items), as written, on the Plan Notes tab and again under Prin Detail. */
export function PlanNotes({ d, empty = true }: { d: MemberDetail; empty?: boolean }) {
  const notes = planNotes(d.principal, d.plan)
  if (notes.length === 0) return empty ? <p className="muted">This plan has no notes.</p> : null
  return (
    <div className="dk-notes">
      {notes.map((n, i) => (
        <p key={i} className="dk-note">
          {n}
        </p>
      ))}
    </div>
  )
}

/** Prin Detail: address and personal details, cover dates and employment, plan and organisation, then warranty and remarks. */
export function PrinDetailTab({ d }: { d: MemberDetail }) {
  const p = d.principal
  const plan = [val(p, 'PLNCode'), val(d.plan, 'ProductName')].filter(Boolean).join(' - ')
  return (
    <>
      <Cols template="minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr)">
        <Col>
          <ReadOnly label="Address" value={joined(p, 'MBMAddress1', 'MBMAddress2', 'MBMAddress3')} rows={3} />
          <Pair>
            <ReadOnly label="PostCode" value={val(p, 'MBMPostCode')} />
            <ReadOnly label="City/Town" value={val(p, 'CTYCode')} />
          </Pair>
          <ReadOnly label="State" value={val(p, 'STACode')} />
          <Pair>
            <ReadOnly label="Sex" value={val(p, 'MBMSex')} />
            <ReadOnly label="TakeOver" value={val(p, 'MBMTakeover')} />
          </Pair>
          <Pair>
            <ReadOnly label="Birthdate" value={val(p, 'MBMDOB')} />
            <ReadOnly label="Marital Status" value={val(p, 'MBMMaritalStatus')} />
          </Pair>
          <Pair>
            <ReadOnly label="Race" value={val(p, 'RACCode')} />
            <ReadOnly label="Nationality" value={val(p, 'NATCode')} />
          </Pair>
          <ReadOnly label="Branch" value={val(p, 'MBMBranch') || val(p, 'BRNCode')} />
          <Pair>
            <ReadOnly label="Renewal" value={val(p, 'MBMRenewFlag')} />
            <ReadOnly label="Agent Code" value={val(p, 'MBMAgentCode')} />
          </Pair>
          <Pair>
            <ReadOnly label="Instl Mode" value={val(p, 'MBMInstallment')} />
            <ReadOnly label="Gua. Renew" value={val(p, 'MBMGuaRenewal')} />
          </Pair>
          <Pair>
            <ReadOnly label="Age Band" value={val(p, 'AGECode')} />
            <ReadOnly label="Sub Division" value={val(p, 'MBMSubDivision')} />
          </Pair>
        </Col>
        <Col>
          <ReadOnly label="Ins Type" value={val(d.clinic[0], 'INSType') || val(p, 'INSCode')} />
          <ReadOnly label="Eff Date" value={val(p, 'MBMPayorEffDate')} />
          <ReadOnly label="Final Exp Date" value={val(p, 'MBMFinalExpiryDate')} />
          <ReadOnly label="Bordx. Date" value={val(p, 'MBMBordxDate')} />
          <ReadOnly label="Date Join" value={val(p, 'MBMFirstJoinedDate')} />
          <ReadOnly label="E'yee Num" value={val(p, 'MBMEmployeeNo')} />
          <ReadOnly label="Dept. Name" value={val(p, 'MBMDepartment')} />
          <ReadOnly label="Grp. Company" value={val(p, 'MBMGroupCompany')} />
          <ReadOnly label="Position" value={val(p, 'MBMPosition')} />
          <ReadOnly label="Grp Cat." value={val(p, 'MBMGroupCategory')} />
        </Col>
        <Col>
          <ReadOnly label="Plan Code" value={plan} />
          <ReadOnly label="Exp Date" value={val(p, 'MBMPayorExpDate')} />
          <ReadOnly label="Next Due Date" value={val(p, 'MBMNextDueDate')} />
          <ReadOnly label="DOR" value={val(p, 'MBMValueDate')} />
          <Pair>
            <ReadOnly label="Pol. Year" value={policyYear(p, d)} />
            <ReadOnly label="Bat Num" value={val(p, 'MBMBatchNo')} />
          </Pair>
          <ReadOnly label="Cost Center" value={val(p, 'MBMCostCenter')} />
          <ReadOnly label="Division" value={val(p, 'MBMDivision')} />
          <ReadOnly label="Subsidiary" value={val(p, 'Subsidiary')} />
          <ReadOnly label="Premium" value={amount(p, 'MBMPremium')} num />
          <ReadOnly label="MCO Fee" value={amount(p, 'MBMMCOFee')} num />
        </Col>
      </Cols>
      <Cols count={2}>
        <Col>
          <ReadOnly label="Principal Warranty" value={val(p, 'MBMExclusion')} rows={3} />
        </Col>
        <Col>
          <ReadOnly label="Remarks" value={val(p, 'MBMRemarks')} rows={3} />
        </Col>
      </Cols>
      <LimitRow d={d} annual={amount(d.annualLimit, 'AnnLimit')} balance={amount(p, 'MBMAvailableLimit')} coverId="00" />
      {planNotes(p, d.plan).length > 0 && (
        <section className="dk-limits" aria-label="Plan notes">
          <h4 className="dk-notes-title">Plan Notes</h4>
          <PlanNotes d={d} />
        </section>
      )}
    </>
  )
}

const coveredColumns: Column[] = [
  { key: 'MBMCName', label: 'Name' },
  { key: 'MBMCICBCPPNo', label: 'IC No.' },
  { key: 'MBMCDOB', label: 'Birthdate' },
  { key: 'MBMCSex', label: 'Sex' },
  { key: 'MBMCAdultChild', label: 'Adult/Child' },
  { key: 'MBMCRELCode', label: 'Relation' },
  { key: 'MBMCStatus', label: 'Status' },
  { key: 'MBMCCoverID', label: 'ID' },
  { key: 'MBMCPLNCode', label: 'Plan' },
  { key: 'MBMCEffDate', label: 'EffDate' },
  { key: 'MBMCExpDate', label: 'ExpDate' },
  { key: 'MBMCClmNonPayFr', label: 'Clm Non Pay Fr' },
  { key: 'MBMCClmNonPayTo', label: 'Clm Non Pay To' },
]

/** Supp: the covered person picked in the list below, in the desktop's four columns, the limit line, then the list. */
export function SuppTab({ d }: { d: MemberDetail }) {
  const [coverId, setCoverId] = useState(() => val(d.coveredPersons[0], 'MBMCCoverID'))
  if (d.coveredPersons.length === 0) return <p className="muted">No covered persons.</p>
  const c = d.coveredPersons.find((r) => val(r, 'MBMCCoverID') === coverId) ?? d.coveredPersons[0]
  return (
    <>
      <Cols template="minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.15fr)">
        <Col>
          <ReadOnly label="Salutation" value={val(c, 'MBMCSalutation')} />
          <ReadOnly label="R'Ship" value={val(c, 'MBMCRELCode')} />
          <ReadOnly label="Adult/Child" value={val(c, 'MBMCAdultChild')} />
          <ReadOnly label="Sex" value={val(c, 'MBMCSex')} />
          <ReadOnly label="Prev. Pln" value={val(c, 'MBMCPrevPLNCode')} />
          <ReadOnly label="T/O Ins" value={val(c, 'MBMCPrevInsCom')} />
          <ReadOnly label="Disc Req" value={val(c, 'MBMCStaffDec')} />
          <ReadOnly label="R&B Amt" value={amount(c, 'MBMCRBAmt')} num />
          <ReadOnly label="Load'g Prem" value={amount(c, 'MBMCLoadingPrem')} num />
          <ReadOnly label="Und Excess" value={amount(c, 'MBMCUndExcess')} num />
        </Col>
        <Col span={2}>
          <ReadOnly label="Name" value={val(c, 'MBMCName')} />
          <Pair>
            <Col>
              <ReadOnly label="DOB" value={val(c, 'MBMCDOB')} />
              <ReadOnly label="Pay Prem Gross" value={amount(c, 'MBMCPayorPremGross')} num />
              <ReadOnly label="Pay MCO Gross" value={amount(c, 'MBMCPayorMCOGross')} num />
              <ReadOnly label="Policy Disc." value={val(c, 'MBMCPolicyDisc')} num />
              <ReadOnly label="Pol. Disc. Amt" value={amount(c, 'MBMCFamDiscAmt')} num />
            </Col>
            <Col>
              <ReadOnly label="Pln Code" value={val(c, 'MBMCPLNCode')} />
              <ReadOnly label="Pay Prem Net" value={amount(c, 'MBMCPayorPremNet')} num />
              <ReadOnly label="Pay MCO Net" value={amount(c, 'MBMCPayorMCONet')} num />
              <ReadOnly label="Renewal Disc." value={val(c, 'MBMCRenewalDisc')} num />
              <ReadOnly label="Ren. Disc. Amt" value={amount(c, 'MBMCRenewDiscAmt')} num />
            </Col>
          </Pair>
          <Pair>
            <ReadOnly label="Allergic" value={val(c, 'MBMCAllergic')} rows={3} />
            <ReadOnly label="Supplementary Warranty" value={val(c, 'MBMCExclusion')} rows={3} />
          </Pair>
        </Col>
        <Col>
          <ReadOnly label="IC Num" value={val(c, 'MBMCICBCPPNo')} />
          <ReadOnly label="EffDate" value={val(c, 'MBMCEffDate')} />
          <ReadOnly label="ExpDate" value={val(c, 'MBMCExpDate')} />
          <ReadOnly label="Pay Remarks" value={val(c, 'MBMCPAYRemarks')} />
          <ReadOnly label="Pay MBM No" value={val(c, 'MBMCPAYNo')} />
          <ReadOnly label="Pay Seq" value={val(c, 'MBMCPAYSeqNo')} />
          <ReadOnly label="Client No" value={val(c, 'MBMCClientNO')} />
          <ReadOnly label="Client ID" value={val(c, 'MBMCClientID')} />
          <ReadOnly label="Status" value={val(c, 'MBMCStatus')} />
          <ReadOnly label="Cancel Date" value={val(c, 'MBMCCancelDate')} />
        </Col>
      </Cols>
      <LimitRow d={d} annual={amount(c, 'MBMCAnnualLimit')} balance={amount(c, 'MBMCAvailableLimit')} coverId={val(c, 'MBMCCoverID')} />
      <DataTable
        columns={coveredColumns}
        rows={d.coveredPersons}
        rowKey="MBMCCoverID"
        selectedKey={String(c.MBMCCoverID)}
        onSelect={(r) => setCoverId(val(r, 'MBMCCoverID'))}
      />
    </>
  )
}
