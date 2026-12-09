// Worksheet > Worksheet Enquiry (legacy frmWorksheetEnq, "Worksheet Enquiry"): pick a case and a version of its worksheet and see the
// saved worksheet read-only: member and case details, invoices, the benefit grid with the saved figures, not-covered items, top-up,
// remarks and guarantee letters. The desktop form was also the Adjustment editor; here nothing can be changed.

import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Access, useAuth } from '../../auth/access'
import { Button } from '../../components/Button'
import { ReadField, SelectField, TextField } from '../../components/Field'
import { ActionBar, PageShell, Stat } from '../../components/Screen'
import { Tabs } from '../../components/Tabs'
import { ExportMenu } from '../../components/ExportMenu'
import { notify } from '../../lib/notifyStore'
import { isScanCode, resolveScanCode } from '../../lib/scanCodes'
import { api, errorMessage } from '../../api/client'
import { EnquiryCaseDialog } from './EnquiryCaseDialog'
import { AdjustmentEditor } from './AdjustmentEditor'
import { AdjustmentWorksheetTab } from './AdjustmentWorksheet'
import { isSingleVersion } from './adjustmentRules'
import { InvoicesTab, LgTab, NotCoveredTab, PaymentPanel, RemarksTab, TopupTab, WorksheetTab } from './EnquiryTabs'
import { claimTypeOptions, disabilityText, exGratiaOptions, showsBordxInd, versionOptions, worksheetExport } from './enquiryRules'
import type { EnquiryResult } from './enquiryRules'
import { useCloseScreen } from '../../components/screenTab'

const TABS = ['Invoices & Diagnosis', 'Worksheet', 'Reimbursement Not Cover', 'Topup', 'Remarks', 'LG Listing'] as const

interface Request {
  cas: string
  version: string
  claimType: string
}

async function load({ cas, version, claimType }: Request) {
  return (await api.get<EnquiryResult>(`/api/worksheet/enquiry/${encodeURIComponent(cas)}`, { params: { version, claimType } })).data
}

/** Worksheet Enquiry; with <c>adjust</c> it is Worksheet Adjustment: the payment details and remarks can be changed and saved. */
export function WorksheetEnquiryPage({ adjust = false }: { adjust?: boolean }) {
  const navigate = useNavigate()
  const closeScreen = useCloseScreen()
  const { hasAccess } = useAuth()
  const [params] = useSearchParams()
  const first = params.get('cas')?.trim() ?? ''
  const [caseNo, setCaseNo] = useState(first)
  const [claimType, setClaimType] = useState('B')
  const [tab, setTab] = useState(0)
  const [searching, setSearching] = useState(false)
  const [request, setRequest] = useState<Request | null>(first ? { cas: first, version: params.get('version')?.trim() ?? '', claimType: 'B' } : null)
  const [problem, setProblem] = useState('')

  const enquiry = useQuery({
    queryKey: ['worksheet-enquiry', request],
    queryFn: () => load(request!),
    enabled: request !== null,
    retry: false,
    placeholderData: keepPreviousData,
  })
  const result = request ? enquiry.data : undefined
  const version = request?.version || result?.selectedVersion || '1'
  const isMaster = version === 'Master'
  const header = result?.header
  const { disability, icdCodes } = disabilityText(result?.diagnoses ?? [])

  /** cmdDisplay_Click: a scan code opens another screen; otherwise the case is loaded at the version chosen. */
  function go(e?: FormEvent) {
    e?.preventDefault()
    const cas = caseNo.trim()
    if (cas === '') return setProblem('Please select a Case Number !')
    setProblem('')
    if (isScanCode(cas)) {
      const outcome = resolveScanCode(cas)
      setCaseNo('')
      if (outcome.kind === 'open') return navigate(outcome.route)
      return notify(outcome.kind === 'notMigrated' ? `${outcome.label} has not been migrated yet.` : `Unknown scan code ${outcome.code}.`, 'error')
    }
    setRequest({ cas, version: request?.cas === cas ? version : '', claimType: isMaster ? 'B' : claimType })
  }

  /** cboVersion_Click: Master cannot be filtered by claim type or exported. */
  function chooseVersion(next: string) {
    if (!request) return
    const type = next === 'Master' ? 'B' : claimType
    setClaimType(type)
    setRequest({ ...request, version: next, claimType: type })
  }

  function chooseClaimType(next: string) {
    setClaimType(next)
    if (request) setRequest({ ...request, claimType: next })
  }

  function pick(cas: string) {
    setSearching(false)
    setCaseNo(cas)
    setProblem('')
    setRequest({ cas, version: '', claimType })
  }

  const panels = result
    ? [
        <InvoicesTab key="invoices" result={result} disability={disability} icdCodes={icdCodes} />,
        adjust && isSingleVersion(result.selectedVersion) ? (
          <AdjustmentWorksheetTab key={`worksheet-${result.header.caseNo}-${result.selectedVersion}`} result={result} onSaved={() => void enquiry.refetch()} />
        ) : (
          <WorksheetTab key="worksheet" result={result} />
        ),
        <NotCoveredTab key="notcovered" invoices={result.invoices} />,
        <TopupTab key="topup" header={result.header} />,
        <RemarksTab key="remarks" others={result.others} />,
        <LgTab key="lg" header={result.header} rows={result.lgListing} />,
      ]
    : []

  return (
    <PageShell
      title={adjust ? 'Worksheet Adjustment' : 'Worksheet Enquiry'}
      subtitle={
        adjust
          ? "Show a case's saved worksheet and change its limits, payment details and remarks."
          : "Show a case's saved worksheet. Nothing can be changed here."
      }
    >
      <form onSubmit={go} noValidate className="screen-form">
        <fieldset>
          <legend>Case</legend>
          <TextField
            label="Case Num"
            maxLength={15}
            autoFocus
            value={caseNo}
            error={problem ? { type: 'required', message: problem } : undefined}
            onChange={(e) => setCaseNo(e.target.value)}
          />
          <SelectField
            label="Version"
            blank={false}
            options={versionOptions(result?.versions ?? [])}
            value={version}
            onChange={(e) => chooseVersion(e.target.value)}
          />
          <SelectField
            label="Clm Type"
            blank={false}
            options={claimTypeOptions}
            value={claimType}
            disabled={isMaster}
            onChange={(e) => chooseClaimType(e.target.value)}
            hint="Filters the invoice list."
          />
          <ReadField label="WS CLM" value={header?.worksheetStatusText ?? ''} />
          <ReadField label="Ex-Gratia" value={exGratiaOptions[(header?.exGratia ?? '').trim()] ?? ''} />
        </fieldset>

        <ActionBar label="Worksheet enquiry actions">
          <Button variant="primary" type="submit" busy={enquiry.isFetching} busyLabel="Loading…">
            Go
          </Button>
          <Button variant="ghost" onClick={() => setSearching(true)}>
            Search
          </Button>
          {hasAccess(Access.CaseEnquiry) && (
            <Button variant="ghost" disabled={!header} onClick={() => navigate(`/case/enquiry?cas=${encodeURIComponent(header!.caseNo)}`)}>
              Case Enq
            </Button>
          )}
          {hasAccess(Access.MembershipEnquiry) && (
            <Button variant="ghost" disabled={!header?.memberNo} onClick={() => navigate(`/membership/enquiry?mbm=${encodeURIComponent(header!.memberNo!)}`)}>
              MBM Enq
            </Button>
          )}
          <ExportMenu disabled={!result || isMaster} spec={() => (result ? worksheetExport(result) : 'Show a worksheet first.')} />
          <span className="spacer" />
          <Stat label="Versions" value={result?.versions.length ?? 0} />
          <Stat label="Invoices" value={result?.invoices.length ?? 0} />
          <Button variant="link" onClick={closeScreen}>
            Close
          </Button>
        </ActionBar>
      </form>

      {request && enquiry.error && (
        <p role="alert" className="error">
          {errorMessage(enquiry.error)}
        </p>
      )}
      {result && (
        <>
          {result.notices.map((n) => (
            <p key={n} role="status" className="muted">
              {n}
            </p>
          ))}
          <Tabs label="Worksheet sections" tabs={TABS} panels={panels} active={tab} onChange={setTab} />
          {adjust ? (
            <AdjustmentEditor
              key={`${result.header.caseNo}-${result.selectedVersion}-${enquiry.dataUpdatedAt}`}
              result={result}
              onSaved={() => enquiry.refetch()}
            />
          ) : (
            <PaymentPanel header={result.header} others={result.others} showBordxInd={showsBordxInd(result.header.payor)} />
          )}
        </>
      )}
      {searching && <EnquiryCaseDialog onPick={pick} onClose={() => setSearching(false)} />}
    </PageShell>
  )
}
