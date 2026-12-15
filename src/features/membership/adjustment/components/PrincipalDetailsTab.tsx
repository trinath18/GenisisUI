import { errorMessage } from '../../../../api/client'
import { FormField } from '../../../../components/common/FormField'
import { formatDate, formatMoney } from '../../../../lib/format'
import { Col, Cols, Pair, ReadOnly } from '../../components/DesktopForm'
import { OPTIONS } from '../constants'
import { text } from '../memberForm'
import type { AdjustmentLookups, LoadedMembership, MemberForm, Option, Recalculation } from '../types'
import { MemberInput, MemberSelect, MemberTextArea } from './MemberControls'
import { Button } from '../../../../components/Button'

interface PrincipalDetailsTabProps {
  form: MemberForm
  original: LoadedMembership
  lookups: AdjustmentLookups
  plans: Option[]
  onPlanChange: (planCode: string) => void
  recalculation: Recalculation | null
  recalculating: boolean
  recalculateError: unknown
  onRecalculate: () => void
  onUsePremium: () => void
  onUseMco: () => void
  applyAnnualLimit: boolean
  onApplyAnnualLimitChange: (apply: boolean) => void
}

/**
 * Principal Details tab, laid out as on the desktop: address and personal details, then cover dates and employment, then plan and organisation,
 * with Principal Warranty and Remarks under them. The fees and their recalculation (web) follow.
 */
export function PrincipalDetailsTab(props: PrincipalDetailsTabProps) {
  const { form, original, lookups, recalculation } = props
  const member = form.member
  const stored = original.member
  return (
    <>
      <Cols template="minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr)">
        <Col>
          <FormField label="Address">
            <MemberInput form={form} field="address1" maxLength={60} upperCase />
          </FormField>
          <FormField label="Address 2">
            <MemberInput form={form} field="address2" maxLength={60} upperCase />
          </FormField>
          <FormField label="Address 3">
            <MemberInput form={form} field="address3" maxLength={60} upperCase />
          </FormField>
          <Pair>
            <FormField label="PostCode">
              <MemberInput form={form} field="postCode" maxLength={6} />
            </FormField>
            <FormField label="City/Town">
              <MemberSelect form={form} field="city" options={lookups.cities} storeName />
            </FormField>
          </Pair>
          <FormField label="State">
            <MemberSelect form={form} field="state" options={lookups.states} storeName />
          </FormField>
          <Pair>
            <FormField label="Sex">
              <MemberSelect form={form} field="sex" options={OPTIONS.sex} />
            </FormField>
            <FormField label="TakeOver">
              <MemberSelect form={form} field="takeOver" options={OPTIONS.takeOver} allowBlank={false} />
            </FormField>
          </Pair>
          <Pair>
            <FormField label="Birthdate">
              <MemberInput form={form} field="dateOfBirth" type="date" />
            </FormField>
            <FormField label="Marital Status">
              <MemberSelect form={form} field="maritalStatus" options={OPTIONS.maritalStatus} />
            </FormField>
          </Pair>
          <Pair>
            <FormField label="Race">
              <MemberSelect form={form} field="raceCode" options={lookups.races} />
            </FormField>
            <FormField label="Nationality">
              <MemberSelect form={form} field="nationalityCode" options={lookups.nationalities} />
            </FormField>
          </Pair>
          <FormField label="Branch">
            <MemberInput form={form} field="branch" maxLength={50} upperCase />
          </FormField>
          <Pair>
            <FormField label="Renewal">
              <MemberSelect form={form} field="renewal" options={OPTIONS.renewal} />
            </FormField>
            <FormField label="Agent Code">
              <MemberInput form={form} field="agentCode" maxLength={15} />
            </FormField>
          </Pair>
          <Pair>
            <FormField label="Instl Mode">
              <MemberSelect form={form} field="installmentMode" options={OPTIONS.installmentMode} />
            </FormField>
            <ReadOnly label="Gua. Renew" value={text(member.guaranteeRenewal)} />
          </Pair>
          <Pair>
            <ReadOnly label="Age Band" value={text(member.ageCode)} />
            <FormField label="Sub Division">
              <MemberInput form={form} field="subDivision" maxLength={100} />
            </FormField>
          </Pair>
        </Col>
        <Col>
          <ReadOnly label="Ins Type" value={text(member.insuredType)} />
          <FormField label="Eff Date">
            <MemberInput form={form} field="payorEffectiveDate" type="date" />
          </FormField>
          <ReadOnly label="Final Exp Date" value={formatDate(stored.finalExpiryDate)} />
          <FormField label="Bordx. Date">
            <MemberInput form={form} field="bordxDate" type="date" />
          </FormField>
          <FormField label="Date Join">
            <MemberInput form={form} field="dateJoined" type="date" />
          </FormField>
          <FormField label="E'yee Num">
            <MemberInput form={form} field="employeeNo" maxLength={15} />
          </FormField>
          <FormField label="Dept. Name">
            <MemberInput form={form} field="department" maxLength={250} />
          </FormField>
          <FormField label="Grp. Company">
            <MemberInput form={form} field="groupCompany" maxLength={150} />
          </FormField>
          <FormField label="Position">
            <MemberInput form={form} field="position" maxLength={100} />
          </FormField>
          <FormField label="Grp Cat.">
            <MemberInput form={form} field="groupCategory" maxLength={100} />
          </FormField>
        </Col>
        <Col>
          <FormField label="Plan Code">
            {form.editable ? (
              <select value={text(member.planCode)} disabled={form.busy} onChange={(e) => props.onPlanChange(e.target.value)}>
                <option value={text(stored.planCode)}>{text(stored.planCode)}</option>
                {props.plans
                  .filter((p) => p.code !== stored.planCode)
                  .map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.code} - {p.name}
                    </option>
                  ))}
              </select>
            ) : (
              <input value={text(member.planCode)} disabled />
            )}
          </FormField>
          <FormField label="Exp Date">
            <MemberInput form={form} field="payorExpiryDate" type="date" />
          </FormField>
          <FormField label="Next Due Date">
            <MemberInput form={form} field="nextDueDate" type="date" />
          </FormField>
          <ReadOnly label="DOR" value={formatDate(stored.valueDate)} />
          <Pair>
            <ReadOnly label="Pol. Year" value={text(member.policyYear)} />
            <ReadOnly label="Bat Num" value={text(member.batchNo)} />
          </Pair>
          <FormField label="Cost Center">
            <MemberInput form={form} field="costCenter" maxLength={100} />
          </FormField>
          <FormField label="Division">
            <MemberInput form={form} field="division" maxLength={100} />
          </FormField>
          <FormField label="Subsidiary">
            <MemberInput form={form} field="subsidiary" maxLength={200} />
          </FormField>
          <ReadOnly label="Adult/Child" value={text(member.adultChild)} />
          <ReadOnly label="Other IC" value={text(member.otherIc)} />
          {original.clinic && <ReadOnly label="Clinical Plan" value={`${text(original.clinic.planCode)} / ${text(original.clinic.insuredType)}`} />}
        </Col>
      </Cols>
      <Cols count={2}>
        <Col>
          <FormField label="Principal Warranty" wide>
            <MemberTextArea form={form} field="exclusion" rows={3} />
          </FormField>
        </Col>
        <Col>
          <FormField label="Remarks" wide>
            <MemberTextArea form={form} field="remarks" rows={3} />
          </FormField>
        </Col>
      </Cols>
      <Cols count={4} className="dk-limits">
        <Col>
          <FormField label="Basic Premium">
            <MemberInput form={form} field="basicPremium" type="number" />
          </FormField>
        </Col>
        <Col>
          <FormField label="Premium">
            <MemberInput form={form} field="premium" type="number" />
          </FormField>
        </Col>
        <Col>
          <FormField label="MCO Fee">
            <MemberInput form={form} field="mcoFee" type="number" />
          </FormField>
        </Col>
        <Col>
          <ReadOnly label="Available Limit" value={formatMoney(stored.availableLimit)} num flag />
        </Col>
      </Cols>
      {form.editable && (
        <div className="dk-recalc">
          <div className="actions">
            <Button variant="ghost" disabled={props.recalculating || form.busy} onClick={props.onRecalculate}>
              Recalculate fees
            </Button>
          </div>
          {props.recalculateError != null && (
            <p className="error" role="alert">
              {errorMessage(props.recalculateError)}
            </p>
          )}
          {recalculation && (
            <div>
              <p className="muted">
                Age band {recalculation.ageCode} ({recalculation.adultChild}); premium {formatMoney(recalculation.premium)} (basic{' '}
                {formatMoney(recalculation.basicPremium)}); MCO {formatMoney(recalculation.mco)}; annual limit {formatMoney(recalculation.annualLimit)}.
              </p>
              {recalculation.warnings.map((w) => (
                <p key={w} className="warning">
                  {w}
                </p>
              ))}
              <div className="actions">
                <Button variant="ghost" onClick={props.onUsePremium}>
                  Use new premium
                </Button>
                <Button variant="ghost" disabled={Number(member.mcoFee) === recalculation.mco} onClick={props.onUseMco}>
                  Change member's MCO Fee
                </Button>
                {recalculation.annualLimit != null && recalculation.annualLimit !== Number(stored.availableLimit ?? 0) && (
                  <label>
                    <input type="checkbox" checked={props.applyAnnualLimit} onChange={(e) => props.onApplyAnnualLimitChange(e.target.checked)} /> Change Annual
                    Limit to {formatMoney(recalculation.annualLimit)}
                  </label>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </>
  )
}
