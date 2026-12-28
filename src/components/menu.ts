// The sidebar menu: the desktop's top menus in their order down the left. Clicking one opens the Menu frame beside it with that menu's items, the items of a
// sub-menu (the `group` of an item) in a nested group (Amendment No. 14). Items the user has no right to are left out; a menu or sub-menu with none left is
// shown greyed out rather than taken away.

import { Access } from '../auth/access'

export interface MenuItem {
  to: string
  label: string
  access: number
  /** The desktop sub-menu the item sits in (consecutive items with the same group form one sub-menu). */
  group?: string
  /** A line above the item, setting it apart from the ones before (Worksheet's send and tracking screens). */
  divider?: boolean
  /** The caption of the item's tab when its label does not say it well ("WS Registration" opens as "Worksheet Registration"). */
  tab?: string
}

export interface MenuSection {
  label: string
  /** Its sub-menus are fixed headings, always open, rather than sub-menus that open and close (Accounts & Finance). */
  headings?: boolean
  items: MenuItem[]
}

/** A link, or a group of links; a group the user has no right to any screen of is `disabled` (shown greyed out, with no children). */
export type MenuNode =
  { kind: 'link'; label: string; to: string; divider?: boolean } | { kind: 'group'; label: string; children: MenuNode[]; disabled?: boolean; heading?: boolean }

export const menuSections: MenuSection[] = [
  {
    label: 'Membership',
    items: [
      { to: '/membership/registration', label: 'Manual Registration', access: Access.MembershipRegistration, tab: 'Membership Registration' },
      { to: '/membership/adjustment', label: 'Adjustment', access: Access.MembershipAdjustment },
      { to: '/membership/enquiry', label: 'Enquiry', access: Access.MembershipEnquiry },
      { to: '/membership/leaflet-card', label: 'Leaflet & Card', access: Access.MembershipEnquiry },
      { to: '/membership/card-control', label: 'Card Sending Mode', access: Access.MembershipAdjustment },
      { to: '/membership/reinstatement', label: 'Member Reinstatement', access: Access.MembershipAdjustment },
      { to: '/membership/mco-pending', label: 'MCO Pending', access: Access.MembershipAdjustment },
      { to: '/membership/deletion', label: 'Deletion', access: Access.MembershipAdjustment },
      { to: '/membership/tracking', label: 'Tracking', access: Access.MembershipTracking },
      { to: '/membership/pluto-upload', label: 'Upload Membership Excel', access: Access.MembershipUploadBordx },
      { to: '/membership/pluto-ascii', label: 'Generate Membership ASCII', access: Access.MembershipUploadBordx },
      { to: '/membership/upload-bordx', label: 'Upload Bordx', access: Access.MembershipUploadBordx },
      { to: '/membership/temp-registration', label: 'Temp MBM Reg', access: Access.MembershipRegistration },
      { to: '/membership/temp-adjustment', label: 'Temp MBM Adj', access: Access.MembershipAdjustment },
    ],
  },
  {
    // Case without sub-menus, four items renamed (Amendment No. 13); the desktop grouped them as Case Workflow, Review & Listing, Transfers & Reference and Exports.
    label: 'Case',
    items: [
      { to: '/case/registration', label: 'Registration', access: Access.CaseRegistration },
      { to: '/case/adjustment', label: 'Adjustment', access: Access.CaseAdjustment },
      { to: '/case/enquiry', label: 'Enquiry', access: Access.CaseEnquiry },
      { to: '/case/tracking', label: 'Tracking', access: Access.CaseTracking },
      { to: '/case/listing', label: 'Inpatient Case Listing', access: Access.CaseListing },
      { to: '/case/audit-review', label: 'Audit Review', access: Access.CaseAuditReview },
      { to: '/case/pay-claim', label: 'Pay & Claim', access: Access.CasePayClaim },
      { to: '/case/non-disclosure', label: 'Non-Disclosure Info', access: Access.CaseNonDisclosure },
      { to: '/case/member-letters', label: 'Member Letter Requests', access: Access.MemberLetters },
      { to: '/case/member-claims', label: 'Member Claims', access: Access.MemberClaims },
      { to: '/case/transfer', label: 'Case Transfer', access: Access.CaseTransfer },
      { to: '/case/panel-hospitals', label: 'Panel Hospital Listing', access: Access.PanelHospitals },
      { to: '/case/mma-cpt', label: 'MMA / CPT Check', access: Access.MmaCpt },
      { to: '/case/claim-ascii', label: 'Export Claim ASCII', access: Access.ClaimAscii },
      { to: '/case/case-ascii', label: 'Export Case ASCII', access: Access.CaseAscii },
    ],
  },
  {
    label: 'Invoice',
    items: [
      { to: '/invoice/processing', label: 'Invoice Processing', access: Access.InvoiceProcessing },
      { to: '/invoice/original-update', label: 'Original Invoice Update', access: Access.InvoiceOriginalUpdate },
      { to: '/invoice/member-accounting', label: 'Invoice MBM Accounting', access: Access.InvoiceMemberAccounting },
      { to: '/invoice/hospital-accounting', label: 'Invoice HOS Accounting', access: Access.InvoiceHospitalAccounting },
      { to: '/invoice/tracking', label: 'Invoice Tracking', access: Access.InvoiceTracking },
    ],
  },
  {
    // Worksheet without sub-menus, the items named WS (Amendment No. 12). The desktop had Accounts & Tracking as a sub-menu of Worksheet; its three items are
    // back in Worksheet, after a divider, and the separate Accounts & Tracking menu is gone.
    label: 'Worksheet',
    items: [
      { to: '/worksheet/registration', label: 'WS Registration', access: Access.WorksheetRegistration, tab: 'Worksheet Registration' },
      { to: '/worksheet/adjustment', label: 'WS Adjustment', access: Access.WorksheetAdjustment, tab: 'Worksheet Adjustment' },
      { to: '/worksheet/enquiry', label: 'WS Enquiry', access: Access.WorksheetEnquiry, tab: 'Worksheet Enquiry' },
      { to: '/worksheet/send-to-accounts', label: 'WS Send to A/C', access: Access.WorksheetSendToAccounts, tab: 'Worksheet Send to A/C', divider: true },
      { to: '/worksheet/send-to-ar', label: 'WS Send to A/R', access: Access.WorksheetSendToAr, tab: 'Worksheet Send to A/R' },
      { to: '/worksheet/tracking', label: 'WS Tracking', access: Access.WorksheetTracking, tab: 'Worksheet Tracking' },
    ],
  },
  {
    // P19: the desktop's Authorize Claims, renamed Claims Report and without sub-menus (Claim Tracking, DCU Tracking): five items. Claim Report 2 is the
    // DCU Tracking > Claim Report (FrmDCUReport1).
    label: 'Claims Report',
    items: [
      { to: '/authorize/claim-report-1', label: 'Claim Report 1', access: Access.AuthorizeClaimTracking, tab: 'Claim Report 1' },
      { to: '/authorize/dcu-report', label: 'Claim Report 2', access: Access.AuthorizeDcuReport, tab: 'Claim Report 2' },
      { to: '/authorize/claim-report-3', label: 'Claim Report 3', access: Access.AuthorizeClaimTracking, tab: 'Claim Report 3' },
      { to: '/authorize/claim-report-4', label: 'Claim Report 4', access: Access.AuthorizeClaimTracking, tab: 'Claim Report 4' },
      // Claim Pass to A/C opens Worksheet > WS Send to A/C (FrmWksSendToAC, "Claims Send To A/C"), keeping that screen's tab.
      { to: '/worksheet/send-to-accounts', label: 'Claim Pass to A/C', access: Access.WorksheetSendToAccounts },
    ],
  },
  {
    // Desktop order of the Claim Bordx menu; items still to migrate are shown disabled. Insert Worksheet is the form Case > Inpatient Case Listing opens (FrmWksBordx).
    label: 'Claim Bordx',
    items: [
      { to: '/claim-bordx/insert-worksheet', label: 'Insert Worksheet', access: Access.ClaimBordx, group: 'Worksheet' },
      { to: '/claim-bordx/remove-worksheet', label: 'Remove Worksheet', access: Access.ClaimBordx, group: 'Worksheet' },
      { to: '/claim-bordx/print-bordx', label: 'Print Bordx', access: Access.ClaimBordxPrint },
      { to: '/claim-bordx/print-recovery', label: 'Print Recovery', access: Access.ClaimBordx },
      { to: '/claim-bordx/payment-advice-bordx', label: 'Generate Bordx No', access: Access.ClaimBordx, group: 'Payment Advice' },
      { to: '/claim-bordx/hospital-report', label: 'Hospital Report', access: Access.ClaimBordx, group: 'Payment Advice' },
      { to: '/claim-bordx/update-bordx', label: 'Update Bordx', access: Access.ClaimBordx },
      { to: '/claim-bordx/bordx-send-date', label: 'Bordx Send Date', access: Access.ClaimBordx, group: 'Bor Delivery' },
      { to: '/claim-bordx/send-to-payor', label: 'Send to Payor', access: Access.ClaimBordx, group: 'Bor Delivery' },
      { to: '/claim-bordx/returned-from-payor', label: 'Returned From Payor', access: Access.ClaimBordx, group: 'Bor Delivery' },
      { to: '/claim-bordx/returned-not-approved', label: 'Returned Fr Payor (Not App)', access: Access.ClaimBordx, group: 'Bor Delivery' },
      { to: '/claim-bordx/send-to-accounts', label: 'Send to A/C', access: Access.ClaimBordx, group: 'Bor Delivery' },
      { to: '/claim-bordx/bordx-control', label: 'Bordx Control', access: Access.ClaimBordx, group: 'Monitoring' },
      { to: '/claim-bordx/outstanding-bordx', label: 'Outstanding Bordx', access: Access.ClaimBordx, group: 'Monitoring' },
      { to: '/claim-bordx/approval', label: 'Bordx Approval', access: Access.ClaimBordx },
      { to: '/claim-bordx/storage-claim-files', label: 'Claim files', access: Access.ClaimBordx, group: 'Storage' },
      { to: '/claim-bordx/storage-enquiry', label: 'Storage Enquiry', access: Access.ClaimBordx, group: 'Storage' },
      { to: '/claim-bordx/storage-document', label: 'Document', access: Access.ClaimBordx, group: 'Storage' },
    ],
  },
  {
    // Accounts & Finance (Amendment: the desktop's Contribution Billing and Finance menus in one). Its sub-menus are fixed headings, always open: MCO Fee Billing
    // (Contribution Billing, with Finance > SUN Posting renamed Acc Posting) and Finance. Generate Invoice (Endorsement) is Generate Invoice by endorsement bordx date
    // (its form is not in the source tree); Receipt MCO/Others is Finance > Invoice Receipt (Outstanding).
    label: 'Accounts & Finance',
    headings: true,
    items: [
      {
        to: '/contribution-billing/generate-invoice',
        label: 'Generate Invoice',
        access: Access.ContributionInvoicing,
        group: 'MCO Fee Billing',
        tab: 'Generate Invoice',
      },
      {
        to: '/contribution-billing/generate-invoice-endorsement',
        label: 'Generate Invoice (Endorsement)',
        access: Access.ContributionInvoicing,
        group: 'MCO Fee Billing',
        tab: 'Generate Invoice (Endorsement)',
      },
      {
        to: '/contribution-billing/mco-reinstatement',
        label: 'MCO Reinstatement',
        access: Access.ContributionInvoicing,
        group: 'MCO Fee Billing',
        tab: 'MCO Reinstatement',
      },
      {
        to: '/contribution-billing/refund-listing',
        label: 'Refund Listing',
        access: Access.ContributionRefundListing,
        group: 'MCO Fee Billing',
        tab: 'MCO Refund Listing',
      },
      { to: '/finance/sun-posting', label: 'Acc Posting', access: Access.FinanceSunPosting, group: 'MCO Fee Billing', tab: 'Acc Posting' },
      { to: '/finance/receipt-enquiry', label: 'Receipt Enquiry', access: Access.FinanceReceiptEnquiry, group: 'Finance' },
      { to: '/finance/invoice-receipt', label: 'Invoice Receipt (Outstanding)', access: Access.FinanceInvoiceReceipt, group: 'Finance' },
      { to: '/finance/short-payment', label: 'Short Payment Receipt', access: Access.FinanceShortPayment, group: 'Finance' },
      { to: '/finance/reverse-receipt', label: 'Reverse Receipt', access: Access.FinanceReverseReceipt, group: 'Finance' },
      { to: '/finance/receipt-manual', label: 'Notification / Suspension', access: Access.FinanceReceiptManual, group: 'Finance' },
      { to: '/finance/suspend-active', label: 'Suspend / Active', access: Access.FinanceSuspendActive, group: 'Finance' },
      { to: '/finance/electronic-banking', label: 'Electronic Banking', access: Access.FinanceElectronicBanking, group: 'Finance' },
    ],
  },
  {
    // Desktop order of the Payment menu. Payment > Update Invoice is the form Invoice > Original Invoice Update (frmUpdateInvoice) and To Member > Chq. Reissue (frmPaymentMBMReissue) and Chq. Cancellation (FrmPaymentMBMReverse: a cancelled cheque is the C row Suspend / Active writes) are Finance > Suspend / Active, each listed as another door to the built screen; the forms of To Hospital, Pay2MBM,
    // Pay2MBM(Auto), Payor, Others and PV Update (Manual) are not in the source tree and are rebuilt on the data they read and wrote (the API's docs/payment-screens.md lists the assumptions).
    label: 'Payment',
    items: [
      { to: '/payment/to-hospital', label: 'To Hospital', access: Access.PaymentToHospital },
      { to: '/payment/to-member-auto', label: 'Pay2MBM(Auto)', access: Access.PaymentToMember, group: 'To Member' },
      { to: '/payment/to-member', label: 'Pay2MBM', access: Access.PaymentToMember, group: 'To Member' },
      { to: '/finance/suspend-active', label: 'Chq. Cancellation', access: Access.FinanceSuspendActive, group: 'To Member' },
      { to: '/finance/suspend-active', label: 'Chq. Reissue', access: Access.FinanceSuspendActive, group: 'To Member' },
      { to: '/payment/to-payor', label: 'Payor', access: Access.PaymentPayor },
      { to: '/payment/others', label: 'Others', access: Access.PaymentOthers },
      { to: '/payment/contra-allocation', label: 'Contra Allocation', access: Access.PaymentContraAllocation },
      { to: '/invoice/original-update', label: 'Update Invoice', access: Access.InvoiceOriginalUpdate },
      { to: '/payment/tracking', label: 'Payment Tracking', access: Access.PaymentTracking },
      { to: '/payment/enquiry-hospital', label: 'Payment To Hospital', access: Access.PaymentEnquiry, group: 'Enquiry' },
      { to: '/payment/enquiry-member', label: 'Payment To Member', access: Access.PaymentEnquiry, group: 'Enquiry' },
      { to: '/payment/pv-update', label: 'PV Update (Manual)', access: Access.PaymentPvUpdate },
    ],
  },
  {
    // Desktop order of the Receipt menu; the receipt entry forms still to migrate are shown disabled ("Payor (Manual)" is not marked Required).
    label: 'Receipt',
    items: [
      { to: '/receipt/from-member', label: 'From Member', access: Access.ReceiptMember },
      { to: '/receipt/others', label: 'Others', access: Access.ReceiptOthers },
      { to: '/receipt/from-payor', label: 'Payor', access: Access.ReceiptPayor },
      { to: '/receipt/tracking', label: 'Receipt Tracking', access: Access.ReceiptTracking },
    ],
  },
  {
    // The desktop's Posting > Invoice > Hospital and Member, without the sub-menu (Amendment No. 12). Member Invoice is Accounts & Finance > Acc Posting (the same form, listed as another door).
    label: 'Posting',
    items: [
      { to: '/posting/invoice-hospital', label: 'Hospital Invoice', access: Access.PostingInvoiceHospital },
      { to: '/finance/sun-posting', label: 'Member Invoice', access: Access.FinanceSunPosting },
    ],
  },
  {
    label: 'Maintenance',
    items: [
      { to: '/maintenance/plan', label: 'Plan Maintenance', access: Access.PlanMaintenance },
      { to: '/maintenance/benefits', label: 'Benefits Maintenance', access: Access.BenefitsMaintenance },
      { to: '/maintenance/entity', label: 'Entity Maintenance', access: Access.EntityMaintenance },
      { to: '/maintenance/accounts', label: 'Accounts', access: Access.AccountsMaintenance },
      { to: '/maintenance/account-transaction', label: 'Account Transaction', access: Access.AccountTransaction },
      { to: '/maintenance/member', label: 'Member', access: Access.MemberMaintenance },
      { to: '/maintenance/panel-hospitals', label: 'Panel Hospital Maintenance', access: Access.PanelHospitalMaintenance },
      { to: '/maintenance/company-info', label: 'Company Info', access: Access.CompanyInfo },
      { to: '/maintenance/bill-templates', label: 'Bill Templates', access: Access.BillTemplates },
      { to: '/maintenance/suspension', label: 'Suspension', access: Access.Suspension },
      { to: '/maintenance/surgical-schedule', label: 'Surgical Schedule', access: Access.SurgicalSchedule },
      { to: '/maintenance/mma', label: 'MMA (Procedures/OPCS)', access: Access.MmaEntry },
      { to: '/maintenance/security/department', label: 'Department', access: Access.SecurityDepartment, group: 'Security' },
      { to: '/maintenance/security/role-management', label: 'Role Management', access: Access.SecurityUsers, group: 'Security' },
      { to: '/maintenance/security/user-permission', label: 'User Permission', access: Access.SecurityUsers, group: 'Security' },
    ],
  },
]

/**
 * The tree the user sees: each section a group, its sub-menus nested groups, holding the screens the user may open. A section or sub-menu with no screen the
 * user may open stays in the tree, disabled and empty, so it can be shown greyed out.
 */
export function visibleMenu(sections: MenuSection[], hasAccess: (position: number) => boolean): MenuNode[] {
  return sections.map((section) => {
    const children: MenuNode[] = []
    let sub = null as Extract<MenuNode, { kind: 'group' }> | null
    for (const item of section.items) {
      const allowed = hasAccess(item.access)
      const link: MenuNode = { kind: 'link', label: item.label, to: item.to, ...(item.divider ? { divider: true } : {}) }
      if (!item.group) {
        sub = null
        if (allowed) children.push(link)
      } else {
        if (sub?.label !== item.group) {
          sub = { kind: 'group', label: item.group, children: [], disabled: true, ...(section.headings ? { heading: true } : {}) }
          children.push(sub)
        }
        if (allowed) {
          sub.children.push(link)
          sub.disabled = false
        }
      }
    }
    const usable = children.some((c) => c.kind === 'link' || !c.disabled)
    return usable ? { kind: 'group', label: section.label, children } : { kind: 'group', label: section.label, children: [], disabled: true }
  })
}

/** Where a screen sits in the menu ("Case", "Case Workflow", "Tracking"), or null for a screen not in the menu. */
export function menuTrail(path: string, sections: MenuSection[]): string[] | null {
  for (const section of sections) {
    const item = section.items.find((i) => i.to === path)
    if (item) return [section.label, ...(item.group ? [item.group] : []), item.label]
  }
  return null
}

/** Whether the page shown is in the group, so the group opens itself. */
export function containsRoute(node: MenuNode, pathname: string): boolean {
  if (node.kind === 'link') return pathname === node.to || pathname.startsWith(`${node.to}/`)
  return node.children.some((c) => containsRoute(c, pathname))
}

/** Every group of the menu, by the path the menu state keys it with ("Case", "Maintenance/Security"). */
export function groupPaths(nodes: MenuNode[], prefix = ''): string[] {
  return nodes.flatMap((n) => {
    if (n.kind !== 'group') return []
    const path = prefix ? `${prefix}/${n.label}` : n.label
    return [path, ...groupPaths(n.children, path)]
  })
}

/**
 * The groups' open state after the user clicked the group at `path`. Closing it closes only it. Opening it closes every other group (Amendment
 * No. 13: one main menu open at a time), keeps the groups it sits in open, and leaves the groups inside it to follow the page shown.
 */
export function toggleGroup(nodes: MenuNode[], open: Record<string, boolean>, path: string, isOpen: boolean): Record<string, boolean> {
  if (isOpen) return { ...open, [path]: false }
  const next: Record<string, boolean> = {}
  for (const p of groupPaths(nodes)) {
    if (p === path || path.startsWith(`${p}/`)) next[p] = true
    else if (!p.startsWith(`${path}/`)) next[p] = false
  }
  return next
}

/** The top bar's menu button (three lines): it shows the menu panel, or hides it. */
export const menuButtonLabel = (shown: boolean) => (shown ? 'Hide menu' : 'Show menu')

/** The main menu whose items the Menu frame shows for the page at `pathname` (the one that holds it), or null. */
export function menuOf(nodes: MenuNode[], pathname: string): string | null {
  return nodes.find((n) => n.kind === 'group' && containsRoute(n, pathname))?.label ?? null
}
