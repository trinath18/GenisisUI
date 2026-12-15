import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import type { FormEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api, errorMessage } from '../../api/client'
import { DataTable } from '../../components/DataTable'
import type { Column } from '../../components/DataTable'
import { FieldGrid } from '../../components/FieldGrid'
import type { Field } from '../../components/FieldGrid'
import { formatDate, formatMoney, formatValue } from '../../lib/format'
import type { Row } from '../../lib/format'
import { MemberSearchDialog } from '../case/CaseRegistrationDialogs'
import { PolicyWordingTab } from '../../features/membership/enquiry/components/PolicyWordingTab'
import {
  accountHistoryColumns, benefitColumns, feeFields, lifetimeColumns, nonDisclosureColumns, policyTermFields, takeoverColumns, worksheetColumns,
} from '../../features/membership/enquiry/enquiryTabColumns'
import { Button } from '../../components/Button'
import { adjacentFrom, planNotes, statusAlerts } from '../../features/membership/enquiry/memberAlerts'
import { notify } from '../../lib/notifyStore'
import { useAuth } from '../../auth/access'
import { policyYear } from '../../features/membership/enquiry/policyYear'
import { PlanNotes, PrinDetailTab, SuppTab } from '../../features/membership/enquiry/components/MemberDetailTabs'
import { amount, val } from '../../features/membership/components/values'
import type { MemberDetail } from '../../features/membership/enquiry/components/MemberDetailTabs'
import { Col, Cols, ReadOnly } from '../../features/membership/components/DesktopForm'

// Membership > Enquiry (frmNewMBMEnquiry), laid out as on the desktop: the Mem Num band with Go / Pre / Next / Search and the policy status boxes,
// the member box (name, policy, IC and the limits), the tab strip, and the command bar at the bottom.

type SearchBy = 'number' | 'name' | 'ic' | 'policy'

const money = (v: unknown) => formatMoney(v)
const text = (row: Row, ...keys: string[]) => keys.map((k) => formatValue(row[k])).filter(Boolean).join(' ')

const searchColumns: Column[] = [
  { key: 'MBMNumber', label: 'Membership No' },
  { key: 'MBMName', label: 'Name' },
  { key: 'MBMIcBcPp', label: 'IC/BC/PP' },
  { key: 'MBMPolicyNo', label: 'Policy No' },
  { key: 'MBMPayorEffDate', label: 'Eff Date' },
  { key: 'MBMPayorExpDate', label: 'Exp Date' },
  { key: 'MBMStatus', label: 'Status' },
  { key: 'MBMGroupCompany', label: 'Group Company' },
]

const principalFields = (d: MemberDetail): Field[] => [
  { label: 'Membership No', key: 'MBMNumber' },
  { label: 'Name', value: (r) => text(r, 'MBMSalutation', 'MBMName') },
  { label: 'IC/BC/PP', key: 'MBMIcBcPp' },
  { label: 'Other IC', key: 'MBMIcBcPp2nd' },
  { label: 'Policy No', key: 'MBMPolicyNo' },
  { label: 'Status', value: (r) => text(r, 'MBMStatus') + (r.MBMDataStatus ? ` (data: ${formatValue(r.MBMDataStatus)})` : '') },
  { label: 'Member Type', key: 'MBMMemberType' },
  { label: 'Insurer', key: 'INSCode' },
  { label: 'Payor', key: 'PAYCode' },
  { label: 'Plan', value: (r) => text(r, 'PLNCode') + (d.plan?.ProductName ? ` - ${formatValue(d.plan.ProductName)}` : '') },
  { label: 'Health Type', key: 'HLTCode' },
  { label: 'Renewal', key: 'MBMRenewFlag' },
  { label: 'Date of Birth', key: 'MBMDOB' },
  { label: 'Sex', key: 'MBMSex' },
  { label: 'Adult/Child', key: 'MBMAdultChild' },
  { label: 'Policy Year', value: (r) => policyYear(r, d) },
  { label: 'Policy Eff Date', key: 'MBMPolEffDate' },
  { label: 'Payor Eff Date', key: 'MBMPayorEffDate' },
  { label: 'Payor Exp Date', key: 'MBMPayorExpDate' },
  { label: 'Final Expiry', key: 'MBMFinalExpiryDate' },
  { label: 'Value Date', key: 'MBMValueDate' },
  { label: 'Bordx Date', key: 'MBMBordxDate' },
  { label: 'Batch No', key: 'MBMBatchNo' },
  { label: 'Invoice No', value: (r) => text(r, 'MBMInvoiceNo') + (r.MBMInvoiceDate ? ` (${formatDate(r.MBMInvoiceDate)})` : '') },
  { label: 'MCO Fee', value: (r) => money(r.MBMMCOFee) },
  { label: 'Premium', value: (r) => money(r.MBMPremium) },
  { label: 'Annual Limit', value: () => money(d.annualLimit?.AnnLimit) },
  { label: 'Available Limit', value: (r) => money(r.MBMAvailableLimit) },
  { label: 'GL Issuance', key: 'MBMGLIssuance' },
  { label: 'Suspended', value: (r) => text(r, 'MBMSuspendStatus') + (r.MBMSuspendDate ? ` ${formatDate(r.MBMSuspendDate)}` : '') },
  { label: 'Cancel Date', key: 'MBMCancelDate' },
  { label: 'Group Company', key: 'MBMGroupCompany' },
  { label: 'Subsidiary', key: 'Subsidiary' },
  { label: 'Payor Group', key: 'PAYGRPCode' },
  { label: 'Employee No', key: 'MBMEmployeeNo' },
  { label: 'Department', key: 'MBMDepartment' },
  { label: 'Age Band', key: 'AGECode' },
  { label: 'Full Cover (BTBG)', key: 'MBMBTBG' },
  { label: 'VIP', key: 'MBMVIP' },
  { label: 'First Joined', key: 'MBMFirstJoinedDate' },
  { label: 'First Membership No', key: 'MBMFirstMemNo' },
  { label: 'Takeover', key: 'MBMTakeover' },
  { label: 'Registered By', key: 'MBMRegUser' },
  { label: 'Phone (H/M/O)', value: (r) => [r.MBMTelnoH, r.MBMTelNoM, r.MBMTelNoO].map(formatValue).filter(Boolean).join(' / ') },
  { label: 'Email', key: 'MBMEmail' },
  { label: 'Address', value: (r) => text(r, 'MBMAddress1', 'MBMAddress2', 'MBMAddress3', 'MBMPostCode', 'STACode'), wide: true },
  { label: 'Allergic', key: 'MBMAllergic', wide: true },
  { label: 'Exclusion', key: 'MBMExclusion', wide: true },
  { label: 'Remarks', key: 'MBMRemarks', wide: true },
  { label: 'Management Notes', key: 'MBMMmgtNotes', wide: true },
  { label: 'Plan Special Note', key: 'PLNSpecialNote', wide: true },
  { label: 'Plan Message', value: () => formatValue(d.plan?.MessagePromt), wide: true },
]

const adjustmentColumns: Column[] = [
  { key: 'MBMAmendID', label: 'ID' },
  { key: 'MBMCoverID', label: 'Cover ID' },
  { key: 'MBMAmendEdtType', label: 'Endt Type' },
  { key: 'MBMAmendDate', label: 'Amend Date' },
  { key: 'MBMAENDtEffDate', label: 'Endt Eff Date' },
  { key: 'MBMAEndtBordxDate', label: 'Bordx Date' },
  { key: 'MBMAEndtBatchNo', label: 'Batch No' },
  { key: 'MBMAmendUser', label: 'User' },
]

const caseColumns: Column[] = [
  { key: 'CASNumber', label: 'Case No' },
  { key: 'MBMCName', label: 'Patient' },
  { key: 'MBMPatientCovID', label: 'Cover ID' },
  { key: 'MBMNumber', label: 'Membership No' },
  { key: 'CASDateAdmitted', label: 'Admitted' },
  { key: 'CASDischargeDate', label: 'Discharged' },
  { key: 'CASStatus', label: 'Status' },
  { key: 'CASClaimability', label: 'Claimability' },
  { key: 'DIAFinalDiag1', label: 'Final Diagnosis' },
  { key: 'HOSName', label: 'Hospital' },
]

const historyColumns: Column[] = [
  { key: 'MBMNumber', label: 'Membership No' },
  { key: 'MBMPolicyNo', label: 'Policy No' },
  { key: 'MBMName', label: 'Name' },
  { key: 'INSCode', label: 'Insurer' },
  { key: 'PAYCode', label: 'Payor' },
  { key: 'PLNCode', label: 'Plan' },
  { key: 'ProductName', label: 'Product' },
  { key: 'MBMPayorEffDate', label: 'Eff Date' },
  { key: 'MBMPayorExpDate', label: 'Exp Date' },
  { key: 'MBMStatus', label: 'Status' },
]

const suppHistoryColumns: Column[] = [
  { key: 'MBMNumber', label: 'Membership No' },
  { key: 'MBMCOVID', label: 'Cover ID' },
  { key: 'MBMCName', label: 'Name' },
  { key: 'PrincipalName', label: 'Principal' },
  { key: 'MBMPolicyNo', label: 'Policy No' },
  { key: 'MBMPayorEffDate', label: 'Eff Date' },
  { key: 'MBMPayorExpDate', label: 'Exp Date' },
  { key: 'MBMStatus', label: 'Status' },
]

const accountColumns: Column[] = [
  { key: 'MBMPatientCovID', label: 'Cover ID' },
  ...['totalApprove', 'totalReimburse', 'totalPayable2Mbm', 'totalPayable2Hos', 'totalPaid2Hos', 'totalPaid2MBM', 'totalPaidByMBM', 'TotalExcess', 'MBMPaidAmt'].map(
    (k) => ({ key: k, label: k.replace(/^total/i, 'Total ').replace(/2/g, ' to '), format: money }),
  ),
]

const tabs = [
  'Prin Detail', 'Supp', 'Plan Notes', 'Adjust History', 'HIS Benefits', 'Current Case', 'Case History', 'Mem History', 'Account', 'Acc History', 'Fees',
  'Non Disclosure', 'Policy Terms', 'LT Limit', 'Policy Wording', 'T/O Claims', 'Notes', 'WS', 'All Fields',
] as const
type Tab = (typeof tabs)[number]

function useMemberData<T>(mbmNumber: string, path: string, enabled: boolean) {
  return useQuery({
    queryKey: ['membership', mbmNumber, path],
    queryFn: async () => (await api.get<T>(`/api/membership/${encodeURIComponent(mbmNumber)}/${path}`)).data,
    enabled,
  })
}

function Loading({ query, children }: { query: { isLoading: boolean; error: unknown }; children: () => React.ReactNode }) {
  if (query.isLoading) return <p className="muted">Loading…</p>
  if (query.error) return <p className="error">{errorMessage(query.error)}</p>
  return <>{children()}</>
}

/** The desktop's member frame: salutation, payor, name, policy and IC, the balance limits, and the alert strip under them. */
function MemberBox({ d, onShowNotes }: { d: MemberDetail; onShowNotes: () => void }) {
  const p = d.principal
  // The short status alerts stay over the member; the plan's long notes are on their own tab, with a pointer to it here.
  const alerts = statusAlerts(p)
  const hasNotes = planNotes(p, d.plan).length > 0
  const suppLimit = val(d.annualLimit, 'SuppLimitStatus')
  return (
    <div className="dk-panel">
      <Cols template="minmax(0, 0.8fr) minmax(0, 1.6fr) minmax(0, 1fr) minmax(0, 1fr)">
        <Col>
          <ReadOnly label="Salutation" value={val(p, 'MBMSalutation')} />
          <ReadOnly label="Payor" value={val(p, 'PAYCode')} />
          <ReadOnly label="Plan" value={val(p, 'PLNCode')} />
        </Col>
        <Col>
          <ReadOnly label="Mem Name" value={val(p, 'MBMName')} />
          <ReadOnly label="Policy Num" value={val(p, 'MBMPolicyNo')} />
          <ReadOnly label="IC Num" value={val(p, 'MBMIcBcPp')} />
        </Col>
        <Col>
          <ReadOnly label="Ann Bal Lmt" value={amount(p, 'MBMAvailableLimit')} num flag />
          <ReadOnly label="Major Medi Lmt" value={amount(p, 'MBMAvailableLimit1')} num flag />
          <ReadOnly label="Hlt Type" value={val(p, 'HLTCode')} />
        </Col>
        <Col>
          <ReadOnly label="H&C" value={val(p, 'HSCLNInd')} flag />
          <ReadOnly label="Deductible Lmt" value={amount(p, 'DEDUCT_LIMIT')} num flag />
          <ReadOnly label="Supp Limit Type" value={suppLimit} />
        </Col>
      </Cols>
      {(alerts.length > 0 || hasNotes) && (
        <div className="dk-cols" style={{ marginTop: 8, gridTemplateColumns: '1fr', gap: 4 }}>
          {alerts.map((a, i) => (
            <p key={i} className={a.critical ? 'dk-strip critical dk-message' : 'dk-strip dk-message'} role="alert">
              {a.text}
            </p>
          ))}
          {hasNotes && (
            <p className="dk-strip dk-message">
              This plan has notes (cover ages, BTBG items).{' '}
              <Button variant="link" onClick={onShowNotes}>
                See Plan Notes
              </Button>
            </p>
          )}
        </div>
      )}
    </div>
  )
}

interface ReportData {
  benefits: { principal: Row[]; supplementary: Row[] }
  cases: Row[]
  caseHistory: Row[]
  history: { principal: Row[]; supplementary: Row[] }
  accountHistory: Row[]
  at: Date
}

/** The printed Member Enquiry report: the member, the plan notes, covered persons, benefits, cases, membership and account history. Shown only on paper. */
function MemberReport({ d, data }: { d: MemberDetail; data: ReportData }) {
  const user = useAuth().session?.user
  const p = d.principal
  const part = (title: string, rows: Row[], columns: Column[]) => (
    <section className="member-report-part">
      <h4>{title}</h4>
      <DataTable columns={columns} rows={rows} empty="None." />
    </section>
  )
  return (
    <div className="print-only print-area member-report">
      <header>
        <h3>Member Enquiry Report</h3>
        <p>
          {val(p, 'MBMNumber')} - {val(p, 'MBMName')}
        </p>
        <p className="muted">
          Printed {formatDate(data.at.toISOString())} {data.at.toLocaleTimeString('en-MY')}
          {user ? ` by ${user.userName || user.userCode}` : ''}
        </p>
      </header>
      {statusAlerts(p).map((a, i) => (
        <p key={i} className="member-report-alert">
          {a.text}
        </p>
      ))}
      <section className="member-report-part">
        <h4>Member</h4>
        <FieldGrid fields={principalFields(d).filter((f) => f.label !== 'Plan Special Note' && f.label !== 'Plan Message' && (!f.wide || (f.value ? f.value(p) : formatValue(p[f.key ?? ''])).trim() !== ''))} row={p} />
      </section>
      {planNotes(p, d.plan).length > 0 && (
        <section className="member-report-part">
          <h4>Plan Notes</h4>
          <PlanNotes d={d} />
        </section>
      )}
      {part('Covered Persons', d.coveredPersons, reportCoveredColumns)}
      {part('HIS Benefits (Principal)', data.benefits.principal, benefitColumns)}
      {data.benefits.supplementary.length > 0 && part('HIS Benefits (Supplementary)', data.benefits.supplementary, benefitColumns)}
      {part('Current Case', data.cases, caseColumns)}
      {part('Case History', data.caseHistory, caseColumns)}
      {part('Membership History (as principal)', data.history.principal, historyColumns)}
      {part('Membership History (as covered person)', data.history.supplementary, suppHistoryColumns)}
      {part('Account History', data.accountHistory, accountHistoryColumns)}
    </div>
  )
}

const reportCoveredColumns: Column[] = [
  { key: 'MBMCCoverID', label: 'ID' },
  { key: 'MBMCName', label: 'Name' },
  { key: 'MBMCICBCPPNo', label: 'IC No.' },
  { key: 'MBMCDOB', label: 'Birthdate' },
  { key: 'MBMCSex', label: 'Sex' },
  { key: 'MBMCRELCode', label: 'Relation' },
  { key: 'MBMCStatus', label: 'Status' },
  { key: 'MBMCPLNCode', label: 'Plan' },
  { key: 'MBMCEffDate', label: 'EffDate' },
  { key: 'MBMCExpDate', label: 'ExpDate' },
  { key: 'MBMCAnnualLimit', label: 'Supp Lmt', format: money },
  { key: 'MBMCAvailableLimit', label: 'Bal. Limit', format: money },
]

function MemberView({ mbmNumber, d }: { mbmNumber: string; d: MemberDetail }) {
  const [tab, setTab] = useState<Tab | 'Others Details'>('Prin Detail')
  const navigate = useNavigate()
  // A double-click (or Enter) on a case opens it in Case Adjustment; on a worksheet, that version in Worksheet Adjustment.
  const openCase = (r: Row) => navigate(`/case/adjustment?cas=${encodeURIComponent(formatValue(r.CASNumber).trim())}`)
  const openWorksheet = (r: Row) => {
    const version = formatValue(r.ClaimVersion).trim()
    navigate(`/worksheet/adjustment?cas=${encodeURIComponent(formatValue(r.CASNumber).trim())}${version ? `&version=${encodeURIComponent(version)}` : ''}`)
  }
  const openHint = (what: string, where: string) => <p className="muted">Double-click a {what} to open it in {where}.</p>
  const adjustments = useMemberData<Row[]>(mbmNumber, 'adjustments', tab === 'Adjust History')
  const cases = useMemberData<Row[]>(mbmNumber, 'cases', tab === 'Current Case')
  const caseHistory = useMemberData<Row[]>(mbmNumber, 'case-history', tab === 'Case History')
  const memHistory = useMemberData<{ principal: Row[]; supplementary: Row[] }>(mbmNumber, 'member-history', tab === 'Mem History')
  const account = useMemberData<Row[]>(mbmNumber, 'account', tab === 'Account')
  const notes = useMemberData<{ exclusions: Row[]; remarks: Row[] }>(mbmNumber, 'notes', tab === 'Notes')
  const benefits = useMemberData<{ principal: Row[]; supplementary: Row[] }>(mbmNumber, 'benefits', tab === 'HIS Benefits')
  const accountHistory = useMemberData<Row[]>(mbmNumber, 'account-history', tab === 'Acc History')
  const fees = useMemberData<Row>(mbmNumber, 'fees', tab === 'Fees')
  const nonDisclosure = useMemberData<Row[]>(mbmNumber, 'non-disclosure', tab === 'Non Disclosure')
  const policyTerms = useMemberData<Row | null>(mbmNumber, 'policy-terms', tab === 'Policy Terms')
  const lifetime = useMemberData<Row[]>(mbmNumber, 'lifetime-limits', tab === 'LT Limit')
  const takeover = useMemberData<Row[]>(mbmNumber, 'takeover-claims', tab === 'T/O Claims')
  const worksheets = useMemberData<Row[]>(mbmNumber, 'worksheets', tab === 'WS')
  const queryClient = useQueryClient()
  const [report, setReport] = useState<ReportData | null>(null)
  const [printing, setPrinting] = useState(false)

  /** Print Report (the desktop's cmdPrint2): reads every part of the report, then prints it once it is on the page. */
  async function print() {
    setPrinting(true)
    const get = <T,>(path: string) =>
      queryClient.fetchQuery({
        queryKey: ['membership', mbmNumber, path],
        queryFn: async () => (await api.get<T>(`/api/membership/${encodeURIComponent(mbmNumber)}/${path}`)).data,
      })
    try {
      const [benefitRows, caseRows, caseHistoryRows, history, accountRows] = await Promise.all([
        get<{ principal: Row[]; supplementary: Row[] }>('benefits'),
        get<Row[]>('cases'),
        get<Row[]>('case-history'),
        get<{ principal: Row[]; supplementary: Row[] }>('member-history'),
        get<Row[]>('account-history'),
      ])
      setReport({ benefits: benefitRows, cases: caseRows, caseHistory: caseHistoryRows, history, accountHistory: accountRows, at: new Date() })
    } catch (e) {
      notify(errorMessage(e), 'error')
    } finally {
      setPrinting(false)
    }
  }
  useEffect(() => {
    if (report) window.print()
  }, [report])

  return (
    <>
      <MemberBox d={d} onShowNotes={() => setTab('Plan Notes')} />
          <div>
            <div className="tabs" role="tablist">
              {tabs.map((t) => (
                <button key={t} role="tab" aria-selected={t === tab} className={t === tab ? 'active' : ''} onClick={() => setTab(t)}>
                  {t === 'Supp' ? `Supp (${d.coveredPersons.length})` : t}
                </button>
              ))}
            </div>
            <div className="tab-body">
              {tab === 'Prin Detail' && <PrinDetailTab d={d} />}
              {tab === 'Supp' && <SuppTab d={d} />}
              {tab === 'Plan Notes' && <PlanNotes d={d} />}
              {tab === 'Others Details' && <FieldGrid fields={principalFields(d)} row={d.principal} />}
              {tab === 'Adjust History' && (
                <Loading query={adjustments}>{() => <DataTable columns={adjustmentColumns} rows={adjustments.data!} />}</Loading>
              )}
              {tab === 'Current Case' && (
                <Loading query={cases}>
                  {() => (
                    <>
                      <DataTable columns={caseColumns} rows={cases.data!} onActivate={openCase} />
                      {cases.data!.length > 0 && openHint('case', 'Case Adjustment')}
                    </>
                  )}
                </Loading>
              )}
              {tab === 'Case History' && (
                <Loading query={caseHistory}>
                  {() => (
                    <>
                      <DataTable columns={caseColumns} rows={caseHistory.data!} onActivate={openCase} />
                      {caseHistory.data!.length > 0 && openHint('case', 'Case Adjustment')}
                    </>
                  )}
                </Loading>
              )}
              {tab === 'Mem History' && (
                <Loading query={memHistory}>
                  {() => (
                    <>
                      <h4>As principal</h4>
                      <DataTable columns={historyColumns} rows={memHistory.data!.principal} />
                      <h4>As covered person</h4>
                      <DataTable columns={suppHistoryColumns} rows={memHistory.data!.supplementary} />
                    </>
                  )}
                </Loading>
              )}
              {tab === 'Account' && <Loading query={account}>{() => <DataTable columns={accountColumns} rows={account.data!} />}</Loading>}
              {tab === 'Notes' && (
                <Loading query={notes}>
                  {() => (
                    <>
                      <h4>Exclusions</h4>
                      <DataTable
                        columns={[
                          { key: 'MBMNumber', label: 'Membership No' },
                          { key: 'INSCode', label: 'Insurer' },
                          { key: 'MBMExclusion', label: 'Exclusion' },
                        ]}
                        rows={notes.data!.exclusions.filter((r) => r.MBMExclusion)}
                      />
                      <h4>Remarks</h4>
                      <DataTable
                        columns={[
                          { key: 'MBMNumber', label: 'Membership No' },
                          { key: 'MBMTakeover', label: 'Takeover' },
                          { key: 'MBMRemarks', label: 'Remarks' },
                        ]}
                        rows={notes.data!.remarks.filter((r) => r.MBMRemarks)}
                      />
                    </>
                  )}
                </Loading>
              )}
              {tab === 'HIS Benefits' && (
                <Loading query={benefits}>
                  {() => (
                    <>
                      <h4>Principal</h4>
                      <DataTable columns={benefitColumns} rows={benefits.data!.principal} empty="No benefit schedule for this plan." />
                      {benefits.data!.supplementary.length > 0 && (
                        <>
                          <h4>Supplementary</h4>
                          <DataTable columns={benefitColumns} rows={benefits.data!.supplementary} />
                        </>
                      )}
                    </>
                  )}
                </Loading>
              )}
              {tab === 'Acc History' && (
                <Loading query={accountHistory}>{() => <DataTable columns={accountHistoryColumns} rows={accountHistory.data!} />}</Loading>
              )}
              {tab === 'Fees' && <Loading query={fees}>{() => <FieldGrid fields={feeFields} row={fees.data!} />}</Loading>}
              {tab === 'Non Disclosure' && (
                <Loading query={nonDisclosure}>{() => <DataTable columns={nonDisclosureColumns} rows={nonDisclosure.data!} />}</Loading>
              )}
              {tab === 'Policy Terms' && (
                <Loading query={policyTerms}>
                  {() => (policyTerms.data ? <FieldGrid fields={policyTermFields} row={policyTerms.data} /> : <p className="muted">No policy terms for this plan.</p>)}
                </Loading>
              )}
              {tab === 'LT Limit' && <Loading query={lifetime}>{() => <DataTable columns={lifetimeColumns} rows={lifetime.data!} />}</Loading>}
              {tab === 'Policy Wording' && <PolicyWordingTab membershipNo={mbmNumber} />}
              {tab === 'T/O Claims' && <Loading query={takeover}>{() => <DataTable columns={takeoverColumns} rows={takeover.data!} />}</Loading>}
              {tab === 'WS' && (
                <Loading query={worksheets}>
                  {() => (
                    <>
                      <DataTable columns={worksheetColumns} rows={worksheets.data!} onActivate={openWorksheet} />
                      {worksheets.data!.length > 0 && openHint('worksheet', 'Worksheet Adjustment')}
                    </>
                  )}
                </Loading>
              )}
              {tab === 'All Fields' && (
                <FieldGrid fields={Object.keys(d.principal).map((k) => ({ label: k, key: k }))} row={d.principal} />
              )}
            </div>
          </div>
      <div className="dk-actions" role="toolbar" aria-label="Member enquiry commands">
        <Button variant="ghost" aria-pressed={tab === 'Others Details'} onClick={() => setTab(tab === 'Others Details' ? 'Prin Detail' : 'Others Details')}>
          Others Details
        </Button>
        <Button variant="primary" busy={printing} busyLabel="Preparing…" disabled={printing} onClick={() => void print()}>
          Print Report
        </Button>
      </div>
      {report && <MemberReport d={d} data={report} />}
    </>
  )
}

export function EnquiryPage() {
  const [params] = useSearchParams()
  const fromUrl = params.get('mbm')
  const [input, setInput] = useState(fromUrl ?? '')
  const [searchOpen, setSearchOpen] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [by, setBy] = useState<SearchBy>('name')
  const [searchText, setSearchText] = useState('')
  const [criteria, setCriteria] = useState<{ by: SearchBy; q: string } | null>(null)
  const [selected, setSelected] = useState<string | null>(fromUrl)

  const search = useQuery({
    queryKey: ['membership-search', criteria],
    queryFn: async () => {
      const { data } = await api.get<Row[]>('/api/membership/search', { params: criteria })
      return data
    },
    enabled: criteria !== null,
  })
  const singleHit = search.data?.length === 1 ? String(search.data[0].MBMNumber) : null
  const member = selected ?? singleHit
  const detail = useQuery({
    queryKey: ['membership', member],
    queryFn: async () => (await api.get<MemberDetail>(`/api/membership/${encodeURIComponent(member!)}`)).data,
    enabled: member !== null,
  })
  const p = detail.data?.principal
  const [stepping, setStepping] = useState(false)
  const [stepError, setStepError] = useState<string | null>(null)

  // The desktop's Pre / Next: the membership number just before or after the one in the box (or the member shown), opened at once.
  async function step(direction: 'previous' | 'next') {
    const from = adjacentFrom(input, member)
    if (!from) return setStepError('Please Enter Membership No')
    setStepping(true)
    setStepError(null)
    try {
      const { data } = await api.get<{ mbmNumber: string }>('/api/membership/adjacent', { params: { from, direction } })
      setInput(data.mbmNumber)
      setCriteria(null)
      setSelected(data.mbmNumber)
    } catch (e) {
      setStepError(errorMessage(e))
    } finally {
      setStepping(false)
    }
  }

  /** Go: the membership number in the box (a part of one lists the matches). */
  function go(e: FormEvent) {
    e.preventDefault()
    if (!input.trim()) return setStepError('Please Enter Membership No')
    setStepError(null)
    setSelected(null)
    setCriteria({ by: 'number', q: input.trim() })
  }

  /** Search: by name, IC or policy number (the desktop's Search MBM window). */
  function find(e: FormEvent) {
    e.preventDefault()
    setStepError(null)
    setSelected(null)
    setCriteria({ by, q: searchText.trim() })
  }

  const shortText = criteria === null && ((searchOpen && searchText.trim().length > 0 && searchText.trim().length < 3) || false)
  return (
    <section className="dk">
      <h2>Member Enquiry</h2>
      <form className="dk-band" onSubmit={go}>
        <label className="form-field">
          <span>Mem Num.</span>
          <input value={input} onChange={(e) => setInput(e.target.value.toUpperCase())} aria-label="Mem Num." />
        </label>
        <div className="dk-group">
          <Button variant="primary" type="submit">
            Go
          </Button>
          <Button variant="ghost" busy={stepping} disabled={stepping} onClick={() => void step('previous')} title="Previous membership number">
            Pre
          </Button>
          <Button variant="ghost" busy={stepping} disabled={stepping} onClick={() => void step('next')} title="Next membership number">
            Next
          </Button>
          <Button variant="ghost" aria-expanded={searchOpen} onClick={() => setSearchOpen((o) => !o)} title="Search on this screen">
            Search
          </Button>
          <Button variant="ghost" onClick={() => setDialogOpen(true)} title="The Search For Member window of Case Registration">
            Search Member
          </Button>
        </div>
        <ReadOnly label="Pol Status" value={val(p, 'MBMStatus')} flag />
        <ReadOnly label="Suspend Date" value={val(p, 'MBMSuspendDate')} />
        <ReadOnly label="Exp. Status" value={val(p, 'MBMExpiredStatus')} flag />
      </form>
      {searchOpen && (
        <form className="dk-band" onSubmit={find} aria-label="Search members">
          <label className="form-field">
            <span>Search by</span>
            <select value={by} onChange={(e) => setBy(e.target.value as SearchBy)} className="short">
              <option value="name">Name</option>
              <option value="ic">IC/BC/PP</option>
              <option value="policy">Policy No</option>
              <option value="number">Membership No</option>
            </select>
          </label>
          <input value={searchText} onChange={(e) => setSearchText(e.target.value)} placeholder="At least 3 characters" aria-label="Search text" />
          <Button variant="primary" type="submit" disabled={searchText.trim().length < 3}>
            Find
          </Button>
        </form>
      )}
      {dialogOpen && (
        <MemberSearchDialog
          searchUrl="/api/membership/search"
          onClose={() => setDialogOpen(false)}
          onPick={(no) => {
            // Two ways to search (P15): the band above, or this window, which opens the picked member here.
            setDialogOpen(false)
            setInput(no)
            setStepError(null)
            setCriteria(null)
            setSelected(no)
          }}
        />
      )}
      {stepError && <p className="error">{stepError}</p>}
      {shortText && <p className="error">Enter at least 3 characters to search.</p>}
      {search.isFetching && <p className="muted">Searching…</p>}
      {search.error && <p className="error">{errorMessage(search.error)}</p>}
      {search.data && search.data.length !== 1 && (
        <div className="dk-panel">
          <p className="muted">
            {search.data.length === 0 ? 'No record found!' : `${search.data.length} result(s)${search.data.length >= 200 ? ' (first 200 shown, refine your search)' : ''}`}
          </p>
          <DataTable columns={searchColumns} rows={search.data} rowKey="MBMNumber" selectedKey={selected ?? undefined} onSelect={(r) => setSelected(String(r.MBMNumber))} />
        </div>
      )}
      {member && detail.isLoading && <p className="muted">Loading…</p>}
      {member && detail.error && <p className="error">{errorMessage(detail.error)}</p>}
      {member && detail.data && <MemberView key={member} mbmNumber={member} d={detail.data} />}
    </section>
  )
}
