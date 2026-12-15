import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { api, errorMessage } from '../../api/client'
import { formatMoney } from '../../lib/format'
import { Button } from '../../components/Button'
import { Col, Cols, Pair, ReadOnly } from '../../features/membership/components/DesktopForm'

// Membership > Registration, laid out like the desktop membership forms: the registration frame (bordx, batch, renewal, insured type, plan), the
// member frame (salutation, payor, name, policy, IC, health type), the Principal Details / Supplementary / Others Details tabs, then the command bar.


interface Option {
  code: string
  name: string
}

interface Lookups {
  healthCodes: Option[]
  payors: Option[]
  insuredTypes: Option[]
  races: Option[]
  nationalities: Option[]
  relationships: Option[]
  states: Option[]
  cities: Option[]
}

interface CoveredPerson {
  relationship: string
  salutation: string
  name: string
  icBcPp: string
  dateOfBirth: string
  sex: string
  occupation: string
  effectiveDate: string
  expiryDate: string
  exclusion: string
  allergic: string
}

const emptyForm = {
  healthCode: '',
  payorCode: '',
  bordxDate: '',
  batchNo: '',
  renewal: 'N',
  previousMembershipNo: '',
  previousPolicyNo: '',
  salutation: '',
  name: '',
  icBcPp: '',
  otherIc: '',
  dateOfBirth: '',
  sex: '',
  raceCode: '',
  nationalityCode: '',
  maritalStatus: '',
  address1: '',
  address2: '',
  address3: '',
  city: '',
  postCode: '',
  state: '',
  telHome: '',
  telMobile: '',
  telOffice: '',
  email: '',
  insuredType: '',
  planCode: '',
  policyNo: '',
  payorEffectiveDate: '',
  payorExpiryDate: '',
  dateJoined: '',
  takeOver: 'N',
  guaranteeRenewal: '',
  installmentMode: '',
  groupCompany: '',
  employeeNo: '',
  department: '',
  branch: '',
  agentCode: '',
  exclusion: '',
  allergic: '',
  remarks: '',
}

type Form = typeof emptyForm
type FormKey = keyof Form

const emptyPerson: CoveredPerson = {
  relationship: '',
  salutation: '',
  name: '',
  icBcPp: '',
  dateOfBirth: '',
  sex: '',
  occupation: '',
  effectiveDate: '',
  expiryDate: '',
  exclusion: '',
  allergic: '',
}

interface CoveredQuote {
  coverId: string
  name: string
  ageCode: string
  adultChild: string
  basicPremium: number
  premium: number
  basicMco: number
  mco: number
  annualLimit: number
}

interface Quote {
  ageCode: string
  adultChild: string
  memberType: string
  lifetimePlan: boolean
  basicPremium: number
  premium: number
  basicMco: number
  mco: number
  annualLimit: number
  coveredPersons: CoveredQuote[]
  warnings: string[]
}

interface SaveResult {
  membershipNo: string
  securityCode: string
  quote: Quote
}

const FAMILY_TYPES = ['F', 'H']
const SALUTATIONS = ['MR', 'MS', 'MDM', 'MRS']
const DATE_FIELDS: FormKey[] = ['bordxDate', 'dateOfBirth', 'payorEffectiveDate', 'payorExpiryDate', 'dateJoined']

const blankToNull = (v: string) => (v.trim() === '' ? null : v.trim())

function toRequest(form: Form, covered: CoveredPerson[]) {
  const body: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(form)) body[k] = blankToNull(v)
  body.batchNo = form.batchNo.trim() === '' ? null : Number(form.batchNo)
  for (const k of DATE_FIELDS) body[k] = blankToNull(form[k])
  body.coveredPersons = FAMILY_TYPES.includes(form.insuredType)
    ? covered.map((p) => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, blankToNull(v)])))
    : []
  return body
}

function Field({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <label className={wide ? 'form-field wide' : 'form-field'}>
      <span>{label}</span>
      {children}
    </label>
  )
}

function Select({ value, onChange, options, blank = '' }: { value: string; onChange: (v: string) => void; options: Option[]; blank?: string }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{blank}</option>
      {options.map((o) => (
        <option key={o.code} value={o.code}>
          {o.code} - {o.name}
        </option>
      ))}
    </select>
  )
}

const names = (values: string[]): Option[] => values.map((v) => ({ code: v, name: v }))
const SEXES: Option[] = [{ code: 'M', name: 'Male' }, { code: 'F', name: 'Female' }]
const MARITAL: Option[] = [{ code: 'S', name: 'Single' }, { code: 'M', name: 'Married' }]
const TAKE_OVER: Option[] = [{ code: 'N', name: 'None' }, { code: 'Y', name: 'Take Over' }, { code: 'C', name: 'Conversion' }]
const GUARANTEE: Option[] = [{ code: '1', name: 'No Life Time Limit' }, { code: '3', name: 'With Life Time Limit' }]
const REG_TABS = ['Principal Details', 'Supplementary', 'Others Details'] as const
type RegTab = (typeof REG_TABS)[number]
/** yyyy-mm-dd as the desktop shows it, dd/mm/yyyy. */
const showDate = (v: string) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? `${v.slice(8, 10)}/${v.slice(5, 7)}/${v.slice(0, 4)}` : v)
const describe = (list: Option[]): Option[] => list.map((o) => ({ code: o.name, name: o.code }))

/** Values to start the form with (Temp MBM Reg pre-fills a renewal); missing fields start empty. */
export interface RegistrationInitial {
  form: Partial<Record<FormKey, string>>
  covered: Partial<CoveredPerson>[]
}

interface RegistrationPageProps {
  initial?: RegistrationInitial
  title?: string
}

export function RegistrationPage({ initial, title = 'Member Registration' }: RegistrationPageProps = {}) {
  const [form, setForm] = useState<Form>(() => ({ ...emptyForm, ...initial?.form }))
  const [covered, setCovered] = useState<CoveredPerson[]>(() => (initial?.covered ?? []).map((p) => ({ ...emptyPerson, ...p })))
  const [saved, setSaved] = useState<SaveResult | null>(null)
  const [shownTab, setTab] = useState<RegTab>('Principal Details')
  /** The supplementary in the Supplementary fields, and its place in the list when one was picked (null: a new one). */
  const [person, setPerson] = useState<CoveredPerson>({ ...emptyPerson })
  const [personIndex, setPersonIndex] = useState<number | null>(null)

  const lookups = useQuery({
    queryKey: ['registration-lookups'],
    queryFn: async () => (await api.get<Lookups>('/api/membership/registration/lookups')).data,
    staleTime: 10 * 60_000,
  })

  const plans = useQuery({
    queryKey: ['registration-plans', form.healthCode, form.payorCode],
    queryFn: async () =>
      (await api.get<Option[]>('/api/membership/registration/plans', { params: { healthCode: form.healthCode, payorCode: form.payorCode } })).data,
    enabled: form.healthCode !== '' && (form.healthCode === 'S' || form.payorCode !== ''),
  })

  const quote = useMutation({
    mutationFn: async () => (await api.post<Quote>('/api/membership/registration/quote', toRequest(form, covered))).data,
  })

  const save = useMutation({
    mutationFn: async () => (await api.post<SaveResult>('/api/membership/registration', toRequest(form, covered))).data,
    onSuccess: (result) => {
      setSaved(result)
      setForm(emptyForm)
      setCovered([])
      quote.reset()
    },
  })

  const set = (key: FormKey) => (value: string) => {
    setForm((f) => ({ ...f, [key]: value, ...(key === 'healthCode' || key === 'payorCode' ? { planCode: '' } : {}) }))
    quote.reset()
    save.reset()
  }
  const text = (key: FormKey, extra: { type?: string; maxLength?: number; upper?: boolean } = {}) => (
    <input
      type={extra.type ?? 'text'}
      value={form[key]}
      maxLength={extra.maxLength}
      onChange={(e) => set(key)(extra.upper ? e.target.value.toUpperCase() : e.target.value)}
    />
  )

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setSaved(null)
    save.mutate()
  }

  if (lookups.isLoading) return <p className="muted">Loading…</p>
  if (lookups.error) return <p className="error">{errorMessage(lookups.error)}</p>
  const l = lookups.data!
  const family = FAMILY_TYPES.includes(form.insuredType)
  // Changing the insured type to a non-family one while on Supplementary goes back to Principal Details.
  const tab = !family && shownTab === 'Supplementary' ? 'Principal Details' : shownTab
  const shownQuote = quote.data
  const error = save.error ?? quote.error

  const personValid = person.name.trim() !== '' && person.relationship !== '' && person.dateOfBirth !== ''
  function keepPerson() {
    if (!personValid) return
    setCovered((list) => (personIndex === null ? [...list, { ...person }] : list.map((p, i) => (i === personIndex ? { ...person } : p))))
    setPerson({ ...emptyPerson })
    setPersonIndex(null)
    quote.reset()
  }
  function clearPerson() {
    setPerson({ ...emptyPerson })
    setPersonIndex(null)
  }
  const personText = (key: keyof CoveredPerson, label: string, extra: { type?: string; maxLength?: number; upper?: boolean } = {}) => (
    <Field label={label}>
      <input
        type={extra.type ?? 'text'}
        value={person[key]}
        maxLength={extra.maxLength}
        onChange={(e) => setPerson((p) => ({ ...p, [key]: extra.upper ? e.target.value.toUpperCase() : e.target.value }))}
      />
    </Field>
  )
  const personSelect = (key: keyof CoveredPerson, label: string, options: Option[]) => (
    <Field label={label}>
      <Select value={person[key]} onChange={(v) => setPerson((p) => ({ ...p, [key]: v }))} options={options} />
    </Field>
  )

  return (
    <section className="dk">
      <h2>{title}</h2>
      {saved && (
        <p className="success dk-message" role="status">
          Registered membership <strong>{saved.membershipNo}</strong> (security code {saved.securityCode}).
        </p>
      )}
      <form className="dk" onSubmit={submit}>
        <div className="dk-panel">
          <Cols template="minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.2fr)">
            <Col>
              <Field label="Bordx Date *">{text('bordxDate', { type: 'date' })}</Field>
              <Field label="Bat. Num *">{text('batchNo', { type: 'number' })}</Field>
            </Col>
            <Col>
              <Field label="Renewal">
                <select value={form.renewal} onChange={(e) => set('renewal')(e.target.value)}>
                  <option value="N">N - New</option>
                  <option value="R">R - Renewal</option>
                  <option value="T">T - Transfer</option>
                </select>
              </Field>
              <Field label="Ins Type *">
                <Select value={form.insuredType} onChange={set('insuredType')} options={l.insuredTypes} />
              </Field>
            </Col>
            <Col>
              {form.renewal !== 'N' && (
                <>
                  <Field label="Prev. Mem No">{text('previousMembershipNo', { maxLength: 15, upper: true })}</Field>
                  <Field label="Prev. Pol No">{text('previousPolicyNo', { maxLength: 25 })}</Field>
                </>
              )}
            </Col>
            <Col>
              <Field label="Plan Code *">
                <Select
                  value={form.planCode}
                  onChange={set('planCode')}
                  options={plans.data ?? []}
                  blank={plans.isFetching ? 'Loading…' : form.healthCode === '' || (form.healthCode !== 'S' && form.payorCode === '') ? 'Pick Hlt Type and Payor first' : ''}
                />
              </Field>
            </Col>
          </Cols>
        </div>

        <div className="dk-panel">
          <Cols template="minmax(0, 0.9fr) minmax(0, 1.8fr) minmax(0, 1.2fr) minmax(0, 1fr)">
            <Col>
              <Field label="Salutation">
                <Select value={form.salutation} onChange={set('salutation')} options={names(SALUTATIONS)} />
              </Field>
              <Field label="Payor *">
                <Select value={form.payorCode} onChange={set('payorCode')} options={l.payors} />
              </Field>
            </Col>
            <Col>
              <Field label="Mem Name *">{text('name', { maxLength: 60, upper: true })}</Field>
              <Field label="Policy Num *">{text('policyNo', { maxLength: 25 })}</Field>
            </Col>
            <Col>
              <Field label="IC. Num *">{text('icBcPp', { maxLength: 30, upper: true })}</Field>
              <Field label="Hlt Type *">
                <Select value={form.healthCode} onChange={set('healthCode')} options={l.healthCodes} />
              </Field>
            </Col>
            <Col>
              <Field label="Other IC">{text('otherIc', { maxLength: 30, upper: true })}</Field>
            </Col>
          </Cols>
        </div>

        <div>
          <div className="tabs" role="tablist">
            {REG_TABS.map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={t === tab}
                className={t === tab ? 'active' : undefined}
                disabled={t === 'Supplementary' && !family}
                title={t === 'Supplementary' && !family ? 'Covered persons can be added for family insured codes (F, H) only.' : undefined}
                onClick={() => setTab(t)}
              >
                {t === 'Supplementary' && covered.length > 0 ? `Supplementary (${covered.length})` : t}
              </button>
            ))}
          </div>
          <div className="tab-body" role="tabpanel" aria-label={tab}>
            {tab === 'Principal Details' && (
              <>
                <Cols template="minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr)">
                  <Col>
                    <Field label="Address *">{text('address1', { maxLength: 50 })}</Field>
                    <Field label="Address 2">{text('address2', { maxLength: 50 })}</Field>
                    <Field label="Address 3">{text('address3', { maxLength: 50 })}</Field>
                    <Pair>
                      <Field label="PostCode *">{text('postCode', { maxLength: 6 })}</Field>
                      <Field label="City/Town">
                        <Select value={form.city} onChange={set('city')} options={describe(l.cities)} />
                      </Field>
                    </Pair>
                    <Field label="State *">
                      <Select value={form.state} onChange={set('state')} options={describe(l.states)} />
                    </Field>
                    <Pair>
                      <Field label="Sex">
                        <Select value={form.sex} onChange={set('sex')} options={SEXES} />
                      </Field>
                      <Field label="TakeOver">
                        <Select value={form.takeOver} onChange={set('takeOver')} options={TAKE_OVER} />
                      </Field>
                    </Pair>
                    <Pair>
                      <Field label="Birthdate *">{text('dateOfBirth', { type: 'date' })}</Field>
                      <Field label="Marital Status">
                        <Select value={form.maritalStatus} onChange={set('maritalStatus')} options={MARITAL} />
                      </Field>
                    </Pair>
                    <Pair>
                      <Field label="Race">
                        <Select value={form.raceCode} onChange={set('raceCode')} options={l.races} />
                      </Field>
                      <Field label="Nationality">
                        <Select value={form.nationalityCode} onChange={set('nationalityCode')} options={l.nationalities} />
                      </Field>
                    </Pair>
                    <Field label="Branch">{text('branch', { maxLength: 50 })}</Field>
                    <Pair>
                      <Field label="Instl Mode">{text('installmentMode', { maxLength: 1, upper: true })}</Field>
                      <Field label="Agent Code">{text('agentCode', { maxLength: 15 })}</Field>
                    </Pair>
                    <Field label="Gua. Renew">
                      <Select value={form.guaranteeRenewal} onChange={set('guaranteeRenewal')} options={GUARANTEE} />
                    </Field>
                  </Col>
                  <Col>
                    <Field label="Eff Date *">{text('payorEffectiveDate', { type: 'date' })}</Field>
                    <Field label="Exp Date *">{text('payorExpiryDate', { type: 'date' })}</Field>
                    <Field label="Date Join">{text('dateJoined', { type: 'date' })}</Field>
                    <Field label="E'yee Num">{text('employeeNo', { maxLength: 15 })}</Field>
                  </Col>
                  <Col>
                    <Field label="Dept. Name">{text('department', { maxLength: 250 })}</Field>
                    <Field label="Grp. Company">{text('groupCompany', { maxLength: 150 })}</Field>
                  </Col>
                </Cols>
                <Cols count={3}>
                  <Col>
                    <Field label="Principal Warranty" wide>
                      <textarea value={form.exclusion} onChange={(e) => set('exclusion')(e.target.value)} rows={3} />
                    </Field>
                  </Col>
                  <Col>
                    <Field label="Allergic" wide>
                      <textarea value={form.allergic} onChange={(e) => set('allergic')(e.target.value)} rows={3} maxLength={500} />
                    </Field>
                  </Col>
                  <Col>
                    <Field label="Remarks" wide>
                      <textarea value={form.remarks} onChange={(e) => set('remarks')(e.target.value)} rows={3} />
                    </Field>
                  </Col>
                </Cols>
              </>
            )}

            {tab === 'Supplementary' && (
              <>
                <div className="dk-with-side">
                  <Cols count={3}>
                    <Col>
                      {personSelect('salutation', 'Salutation', names(SALUTATIONS))}
                      {personSelect('relationship', "R'Ship *", l.relationships)}
                      {personSelect('sex', 'Sex', SEXES)}
                      {personText('occupation', 'Occupation', { maxLength: 30 })}
                    </Col>
                    <Col>
                      {personText('name', 'Name *', { maxLength: 60, upper: true })}
                      {personText('dateOfBirth', 'DOB *', { type: 'date' })}
                      <Field label="Allergic" wide>
                        <textarea rows={3} value={person.allergic} maxLength={500} onChange={(e) => setPerson((p) => ({ ...p, allergic: e.target.value }))} />
                      </Field>
                    </Col>
                    <Col>
                      {personText('icBcPp', 'IC Num', { maxLength: 30, upper: true })}
                      {personText('effectiveDate', 'EffDate', { type: 'date' })}
                      {personText('expiryDate', 'ExpDate', { type: 'date' })}
                      <Field label="Supplementary Warranty" wide>
                        <textarea rows={3} value={person.exclusion} onChange={(e) => setPerson((p) => ({ ...p, exclusion: e.target.value }))} />
                      </Field>
                    </Col>
                  </Cols>
                  <div className="dk-side" role="group" aria-label="Supplementary commands">
                    <Button variant="ghost" disabled={personIndex !== null || !personValid} onClick={keepPerson}>
                      Add
                    </Button>
                    <Button
                      variant="ghost"
                      disabled={personIndex === null}
                      onClick={() => {
                        setCovered((list) => list.filter((_, j) => j !== personIndex))
                        clearPerson()
                        quote.reset()
                      }}
                    >
                      Remove
                    </Button>
                    <Button variant="ghost" disabled={personIndex === null || !personValid} onClick={keepPerson}>
                      Update
                    </Button>
                    <Button variant="ghost" onClick={clearPerson}>
                      Clear
                    </Button>
                  </div>
                </div>
                {covered.length === 0 ? (
                  <p className="muted">No supplementary yet. Fill in the fields and click Add (R&apos;Ship, Name and DOB are required).</p>
                ) : (
                  <div className="table-wrap">
                    <table className="grid">
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Name</th>
                          <th>IC No.</th>
                          <th>Birthdate</th>
                          <th>Sex</th>
                          <th>Relationship</th>
                          <th>EffDate</th>
                          <th>ExpDate</th>
                          <th>Occupation</th>
                        </tr>
                      </thead>
                      <tbody>
                        {covered.map((p, i) => (
                          <tr
                            key={i}
                            className={i === personIndex ? 'clickable selected' : 'clickable'}
                            tabIndex={0}
                            onClick={() => {
                              setPerson({ ...p })
                              setPersonIndex(i)
                            }}
                            onKeyDown={(e) => {
                              if (e.key !== 'Enter') return
                              setPerson({ ...p })
                              setPersonIndex(i)
                            }}
                          >
                            <td>{String(i + 1).padStart(2, '0')}</td>
                            <td>{p.name}</td>
                            <td>{p.icBcPp}</td>
                            <td>{showDate(p.dateOfBirth)}</td>
                            <td>{p.sex}</td>
                            <td>{p.relationship}</td>
                            <td>{showDate(p.effectiveDate)}</td>
                            <td>{showDate(p.expiryDate)}</td>
                            <td>{p.occupation}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}

            {tab === 'Others Details' && (
              <Cols count={2}>
                <Col>
                  <Field label="Tel (Home)">{text('telHome', { maxLength: 20 })}</Field>
                  <Field label="Tel (Mobile)">{text('telMobile', { maxLength: 30 })}</Field>
                  <Field label="Tel (Office)">{text('telOffice', { maxLength: 15 })}</Field>
                </Col>
                <Col>
                  <Field label="Email">{text('email', { type: 'email', maxLength: 70 })}</Field>
                </Col>
              </Cols>
            )}
          </div>
        </div>

        {error && (
          <p className="error dk-message" role="alert">
            {errorMessage(error)}
          </p>
        )}

        {shownQuote && (
          <div className="dk-panel">
            <Cols count={5} className="dk-quote">
              <Col>
                <ReadOnly label="Age Code" value={shownQuote.ageCode} />
                <ReadOnly label="Adult/Child" value={shownQuote.adultChild} />
              </Col>
              <Col>
                <ReadOnly label="Member Type" value={shownQuote.memberType} />
                <ReadOnly label="Lifetime Plan" value={shownQuote.lifetimePlan ? 'Yes' : 'No'} />
              </Col>
              <Col>
                <ReadOnly label="Basic Premium" value={formatMoney(shownQuote.basicPremium)} num />
                <ReadOnly label="Premium" value={formatMoney(shownQuote.premium)} num flag />
              </Col>
              <Col>
                <ReadOnly label="Basic MCO" value={formatMoney(shownQuote.basicMco)} num />
                <ReadOnly label="MCO" value={formatMoney(shownQuote.mco)} num flag />
              </Col>
              <Col>
                <ReadOnly label="Annual Limit" value={formatMoney(shownQuote.annualLimit)} num flag />
              </Col>
            </Cols>
            {shownQuote.coveredPersons.length > 0 && (
              <div className="table-wrap" style={{ marginTop: 10 }}>
                <table className="grid">
                  <thead>
                    <tr>
                      <th>Cover ID</th>
                      <th>Name</th>
                      <th>Age Code</th>
                      <th>A/C</th>
                      <th className="num">Premium</th>
                      <th className="num">MCO</th>
                      <th className="num">Annual Limit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shownQuote.coveredPersons.map((c) => (
                      <tr key={c.coverId}>
                        <td>{c.coverId}</td>
                        <td>{c.name}</td>
                        <td>{c.ageCode}</td>
                        <td>{c.adultChild}</td>
                        <td className="num">{formatMoney(c.premium)}</td>
                        <td className="num">{formatMoney(c.mco)}</td>
                        <td className="num">{formatMoney(c.annualLimit)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {shownQuote.warnings.map((w) => (
              <p key={w} className="warning">
                {w}
              </p>
            ))}
          </div>
        )}

        <div className="dk-actions" role="toolbar" aria-label="Member registration commands">
          <Button variant="ghost" busy={quote.isPending} busyLabel="Calculating…" onClick={() => quote.mutate()} disabled={quote.isPending || save.isPending}>
            Calculate
          </Button>
          <Button variant="primary" type="submit" busy={save.isPending} busyLabel="Saving…" disabled={save.isPending}>
            Save
          </Button>
          <Button
            variant="link"
            onClick={() => {
              setForm(emptyForm)
              setCovered([])
              clearPerson()
              setTab('Principal Details')
              quote.reset()
              save.reset()
              setSaved(null)
            }}
          >
            Clear
          </Button>
        </div>
      </form>
    </section>
  )
}
