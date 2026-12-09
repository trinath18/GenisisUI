import { useSearchParams } from 'react-router-dom'
import { WorksheetEnquiryPage } from './WorksheetEnquiryPage'

/**
 * Worksheet > Worksheet Adjustment (legacy frmWorksheetAdj2013): the worksheet as the Enquiry shows it; on one version the Worksheet tab takes limits typed into the grid and saves them
 * (Save), and the Update button saves the payment details and remarks of the version on show.
 */
export function WorksheetAdjustmentPage() {
  // A link with another case or version (Membership Enquiry's WS tab) opens it afresh, though the screen is kept open in its tab.
  const [params] = useSearchParams()
  return <WorksheetEnquiryPage key={`${params.get('cas') ?? ''}|${params.get('version') ?? ''}`} adjust />
}
