import { useSearchParams } from 'react-router-dom'
import { WorksheetEnquiryPage } from './WorksheetEnquiryPage'

/**
 * Worksheet > Worksheet Adjustment (legacy frmWorksheetAdj2013): the worksheet as the Enquiry shows it, with the Update button that saves the payment details and remarks
 * of the version on show. Approve, credit / debit notes and the letters are not migrated yet.
 */
export function WorksheetAdjustmentPage() {
  // A link with another case or version (Membership Enquiry's WS tab) opens it afresh, though the screen is kept open in its tab.
  const [params] = useSearchParams()
  return <WorksheetEnquiryPage key={`${params.get('cas') ?? ''}|${params.get('version') ?? ''}`} adjust />
}
