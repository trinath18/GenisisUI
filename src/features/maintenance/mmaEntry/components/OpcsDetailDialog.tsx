// Maintenance > MMA: one OPCS code's MMA and 13th Schedule entries side by side (legacy frmMMA13thSchDesc, the ">" beside each line).

import { formatMoney } from '../../../../lib/format'
import { Modal } from '../../../../components/Modal'

export interface OpcsRate {
  code: string
  mmaDescription: string | null
  scheduleDescription: string | null
  mmaBodyPart?: string | null
  scheduleBodyPart?: string | null
  mmaPage?: string | null
  schedulePage?: string | null
  mmaSurgeonFee: number | null
  mmaAnaesthetistFee: number | null
  scheduleSurgeonMax: number | null
  scheduleSurgeonMin: number | null
  scheduleAnaesthetist: number | null
}

const money = (v: number | null | undefined) => (v === null || v === undefined ? '' : formatMoney(v))

export function OpcsDetailDialog({ rate, onClose }: { rate: OpcsRate; onClose: () => void }) {
  const rows: [string, string, string][] = [
    ['Description', rate.mmaDescription ?? '', rate.scheduleDescription ?? ''],
    ['Body Part', rate.mmaBodyPart ?? '', rate.scheduleBodyPart ?? ''],
    ['Page', rate.mmaPage ?? '', rate.schedulePage ?? ''],
    ["Surgeon's Fee", money(rate.mmaSurgeonFee), [money(rate.scheduleSurgeonMin), money(rate.scheduleSurgeonMax)].filter(Boolean).join(' – ')],
    ["Anaesthetist's Fee", money(rate.mmaAnaesthetistFee), money(rate.scheduleAnaesthetist)],
  ]
  return (
    <Modal title={`OPCS ${rate.code}`} onClose={onClose} wide>
      <div className="table-wrap">
        <table className="grid">
          <thead>
            <tr>
              <th />
              <th>MMA</th>
              <th>13th Schedule</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, mma, schedule]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                <td className="wrap">{mma}</td>
                <td className="wrap">{schedule}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted">The 13th Schedule surgeon&apos;s fee shows its minimum – maximum where it has both.</p>
    </Modal>
  )
}
