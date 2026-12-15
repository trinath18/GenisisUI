import { errorMessage } from '../../../../api/client'
import { FormField } from '../../../../components/common/FormField'
import { formatDate } from '../../../../lib/format'
import { Col, Cols, ReadOnly } from '../../components/DesktopForm'
import { OPTIONS } from '../constants'
import { text } from '../memberForm'
import type { LoadedMembership, MemberForm, Option } from '../types'
import { MemberInput, MemberSelect } from './MemberControls'

interface EndorsementPanelProps {
  original: LoadedMembership
  form: MemberForm
  endorsementTypes: Option[]
  editing: boolean
  busy: boolean
  endorsementType: string
  endorsementBordxDate: string
  endorsementEffectiveDate: string
  lastBatch: number | undefined
  /** The member's hospital & clinic indicator (H&C), from the member's enquiry record. */
  hospitalClinic: string
  notice: string | null
  saveError: unknown
  savedMessage: string | null
  onTypeChange: (type: string) => void
  onBordxDateChange: (date: string) => void
  onEffectiveDateChange: (date: string) => void
  onPolicyBlur: () => void
}

/**
 * The two frames under Mem Num on the desktop (frmNewMBMAdjustment): the endorsement frame (Endt. Status and its dates, policy, expiry and data
 * status, batch, H&C and the supplementary limit type), then the member frame (salutation, payor, name, policy, IC, health type, top-up join date).
 */
export function EndorsementPanel(props: EndorsementPanelProps) {
  const { original, form, editing, busy } = props
  const member = form.member
  const limitType = original.limit ? [text(original.limit.suppLimitStatus), text(original.limit.suppLimitDescription)].filter(Boolean).join(' - ') : ''
  return (
    <>
      <div className="dk-panel">
        <Cols template="minmax(0, 1.2fr) minmax(0, 1.1fr) minmax(0, 1fr) minmax(0, 1.3fr)">
          <Col>
            <FormField label="Endt. Status">
              <select value={props.endorsementType} disabled={!editing || busy} onChange={(e) => props.onTypeChange(e.target.value)}>
                <option value="" />
                {props.endorsementTypes.map((t) => (
                  <option key={t.code} value={t.code}>
                    {t.code} - {t.name}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Endt Eff Date">
              <input type="date" value={props.endorsementEffectiveDate} disabled={!editing || busy} onChange={(e) => props.onEffectiveDateChange(e.target.value)} />
            </FormField>
          </Col>
          <Col>
            <ReadOnly label="Pol. Status" value={text(original.member.status)} />
            <FormField label="Endt Bordx Date">
              <input type="date" value={props.endorsementBordxDate} disabled={!editing || busy} onChange={(e) => props.onBordxDateChange(e.target.value)} />
            </FormField>
          </Col>
          <Col>
            <ReadOnly label="Exp. Status" value={text(member.expiredStatus)} />
            <FormField label="Data Status">
              <MemberSelect form={form} field="dataStatus" options={OPTIONS.dataStatus} />
            </FormField>
          </Col>
          <Col>
            <div className="dk-pair">
              <ReadOnly label="Bat. Num" value={text(original.member.batchNo)} />
              <ReadOnly label="Last Batch" value={props.lastBatch != null ? String(props.lastBatch) : ''} />
            </div>
            <div className="dk-pair">
              <ReadOnly label="H&C" value={props.hospitalClinic} flag />
              <span />
            </div>
            {limitType && <p className="dk-strip dk-message">{limitType}</p>}
          </Col>
        </Cols>
      </div>
      <div className="dk-panel">
        <Cols template="minmax(0, 0.8fr) minmax(0, 1.8fr) minmax(0, 1.2fr) minmax(0, 1fr)">
          <Col>
            <FormField label="Salutation">
              <MemberSelect form={form} field="salutation" options={OPTIONS.salutations} storeName />
            </FormField>
            <ReadOnly label="Payor" value={text(member.payorCode)} />
          </Col>
          <Col>
            <FormField label="Mem Name">
              <MemberInput form={form} field="name" maxLength={100} upperCase />
            </FormField>
            <FormField label="Policy Num">
              <input
                value={text(member.policyNo)}
                maxLength={25}
                disabled={!form.editable || form.busy}
                onChange={(e) => form.set('policyNo', e.target.value.toUpperCase())}
                onBlur={props.onPolicyBlur}
              />
            </FormField>
          </Col>
          <Col>
            <FormField label="IC. Num">
              <MemberInput form={form} field="icBcPp" maxLength={30} upperCase />
            </FormField>
            <ReadOnly label="Hlt Type" value={text(member.healthCode)} />
          </Col>
          <Col>
            <ReadOnly label="TopUp Join Date" value={formatDate(original.member.topupJoinDate)} />
            {original.member.topupInd === 'Y' && <ReadOnly label="Top-up No" value={text(original.member.topupNumber)} />}
          </Col>
        </Cols>
      </div>
      {original.blocked && <p className="warning dk-message">{original.blocked}</p>}
      {props.notice && (
        <p className="warning dk-message" role="status">
          {props.notice}
        </p>
      )}
      {props.saveError != null && (
        <p className="error dk-message" role="alert">
          {errorMessage(props.saveError)}
        </p>
      )}
      {props.savedMessage && (
        <p className="success dk-message" role="status">
          {props.savedMessage}
        </p>
      )}
    </>
  )
}
