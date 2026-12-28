import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { errorMessage } from '../../../api/client'
import { Button } from '../../../components/Button'
import { TextAreaField, TextField } from '../../../components/Field'
import { ActionBar } from '../../../components/Screen'
import { ask, notify } from '../../../lib/notifyStore'
import { CASE_NO_MAX, NOTE_MAX } from './requestRules'
import type { RequestActions as Actions } from './requestsApi'

interface Props {
  no: string
  noun: 'request' | 'claim'
  patient: string | null
  caseNo: string | null
  canDecline: boolean
  /** What the member sees once the case is linked. */
  afterLink: string
  api: Actions
  onChanged: () => Promise<unknown>
}

/** Link the registered case, ask the member, or decline. Render it with a key per request, so the boxes start empty. */
export function RequestActions({ no, noun, patient, caseNo, canDecline, afterLink, api, onChanged }: Props) {
  const [note, setNote] = useState('')
  const [newCaseNo, setCaseNo] = useState('')

  // A refused change usually means a colleague was first, so the request is read again either way.
  const change = useMutation({
    mutationFn: (send: () => Promise<string>) => send(),
    onSuccess: (message) => {
      notify(message, 'success')
      setNote('')
      setCaseNo('')
    },
    onError: (error) => notify(errorMessage(error), 'error'),
    onSettled: onChanged,
  })
  const busy = change.isPending

  function askMember() {
    if (!note.trim()) return notify('Please Enter a Message for the Member')
    change.mutate(() => api.ask(no, note))
  }

  async function decline() {
    if (!note.trim()) return notify('Please Enter a Message for the Member')
    if (!(await ask(`Decline ${noun} ${no} for ${patient ?? 'this patient'}?\nThe member will read your message. This cannot be undone.`))) return
    change.mutate(() => api.decline(no, note))
  }

  function linkCase() {
    if (!newCaseNo.trim()) return notify('Please Enter Case No')
    change.mutate(() => api.linkCase(no, newCaseNo.trim()))
  }

  return (
    <>
      <fieldset disabled={busy}>
        <legend>Case for this {noun === 'claim' ? 'Claim' : 'Request'}</legend>
        <p className="muted">
          Register the case in{' '}
          <a href="/case/registration" target="_blank" rel="noopener">
            Case Registration
          </a>{' '}
          (opens in a new tab), then link it here. {afterLink}
        </p>
        <TextField label="Case No" maxLength={CASE_NO_MAX} value={newCaseNo} onChange={(e) => setCaseNo(e.target.value)} />
        <ActionBar label="Case actions">
          <Button variant="primary" busy={busy} onClick={linkCase}>
            {caseNo ? 'Change Case' : 'Link Case'}
          </Button>
        </ActionBar>
      </fieldset>
      <fieldset disabled={busy}>
        <legend>Message to the Member</legend>
        <TextAreaField
          label="Message"
          wide
          maxLength={NOTE_MAX}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          hint="The member reads this text: say what is needed, or why it is declined."
        />
        <ActionBar label="Message actions">
          <Button variant="primary" busy={busy} onClick={askMember}>
            Ask for Information
          </Button>
          {canDecline && (
            <Button variant="danger" busy={busy} onClick={() => void decline()}>
              Decline {noun === 'claim' ? 'Claim' : 'Request'}
            </Button>
          )}
        </ActionBar>
      </fieldset>
    </>
  )
}
