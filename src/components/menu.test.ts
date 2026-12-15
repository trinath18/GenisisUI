import { describe, expect, it } from 'vitest'
import { containsRoute, menuButtonLabel, menuOf, menuSections, menuTrail, toggleGroup, visibleMenu } from './menu'
import type { MenuNode, MenuSection } from './menu'

const sections: MenuSection[] = [
  {
    label: 'Case',
    items: [
      { to: '/case/registration', label: 'Registration', access: 1, group: 'Case Workflow' },
      { to: '/case/enquiry', label: 'Enquiry', access: 2, group: 'Case Workflow' },
      { to: '/case/listing', label: 'Listing', access: 1 },
      { to: '/case/ascii', label: 'Case ASCII', access: 1, group: 'Exports' },
    ],
  },
  { label: 'Payment', items: [{ to: '/payment/x', label: 'X', access: 9 }] },
]

const labels = (nodes: MenuNode[]): unknown[] => nodes.map((n) => (n.kind === 'link' ? n.label : { [n.label]: labels(n.children) }))

describe('the FIS-style menu', () => {
  it('nests each sub-menu in its section and leaves out what the user may not open', () => {
    const tree = visibleMenu(sections, (p) => p === 1)
    expect(labels(tree)).toEqual([{ Case: [{ 'Case Workflow': ['Registration'] }, 'Listing', { Exports: ['Case ASCII'] }] }, { Payment: [] }])
  })

  it('keeps a menu or sub-menu the user may open nothing of, greyed out', () => {
    const tree = visibleMenu(sections, (p) => p === 2)
    const [caseGroup, payment] = tree
    expect(payment).toEqual({ kind: 'group', label: 'Payment', children: [], disabled: true })
    expect(caseGroup.kind === 'group' && caseGroup.disabled).toBeFalsy()
    const [workflow, exports] = caseGroup.kind === 'group' ? caseGroup.children : []
    expect(workflow).toMatchObject({ label: 'Case Workflow', disabled: false, children: [{ label: 'Enquiry' }] })
    expect(exports).toMatchObject({ label: 'Exports', disabled: true, children: [] })
    expect(visibleMenu(sections, () => false).every((n) => n.kind === 'group' && n.disabled)).toBe(true)
  })

  it('shows everything to a user with every right, in the desktop top-menu order', () => {
    const tree = visibleMenu(menuSections, () => true)
    expect(tree.map((n) => n.label)).toEqual([
      'Membership',
      'Case',
      'Invoice',
      'Worksheet',
      'Claims Report',
      'Claim Bordx',
      'Accounts & Finance',
      'Payment',
      'Receipt',
      'Posting',
      'Maintenance',
    ])
    const count = (nodes: MenuNode[]): number => nodes.reduce((n, c) => n + (c.kind === 'link' ? 1 : count(c.children)), 0)
    expect(count(tree)).toBe(107)
  })

  it('puts Contribution Billing and Finance under Accounts & Finance, as fixed headings', () => {
    const tree = visibleMenu(menuSections, () => true)
    const section = tree.find((n) => n.label === 'Accounts & Finance')
    if (section?.kind !== 'group') throw new Error('no Accounts & Finance menu')
    const headings = section.children.map((c) => (c.kind === 'group' ? { label: c.label, heading: c.heading, items: c.children.map((l) => l.label) } : c.label))
    expect(headings).toEqual([
      {
        label: 'MCO Fee Billing',
        heading: true,
        items: ['Generate Invoice', 'Generate Invoice (Endorsement)', 'MCO Reinstatement', 'Refund Listing', 'Acc Posting'],
      },
      {
        label: 'Finance',
        heading: true,
        items: [
          'Receipt Enquiry',
          'Invoice Receipt (Outstanding)',
          'Short Payment Receipt',
          'Reverse Receipt',
          'Notification / Suspension',
          'Suspend / Active',
          'Electronic Banking',
        ],
      },
    ])
  })

  it('opens the group that holds the page shown', () => {
    const [caseGroup] = visibleMenu(sections, () => true)
    expect(containsRoute(caseGroup, '/case/enquiry')).toBe(true)
    expect(containsRoute(caseGroup, '/case/enquiry/123')).toBe(true)
    expect(containsRoute(caseGroup, '/case/enquiry-other')).toBe(false)
    expect(containsRoute(caseGroup, '/payment/x')).toBe(false)
  })
})

describe('opening a group', () => {
  const tree: MenuNode[] = [
    { kind: 'group', label: 'Case', children: [{ kind: 'link', label: 'Enquiry', to: '/case/enquiry' }] },
    { kind: 'group', label: 'Invoice', children: [{ kind: 'link', label: 'Processing', to: '/invoice/processing' }] },
    {
      kind: 'group',
      label: 'Maintenance',
      children: [
        { kind: 'group', label: 'Security', children: [{ kind: 'link', label: 'Department', to: '/m/s/d' }] },
        { kind: 'group', label: 'Accounts', children: [{ kind: 'link', label: 'Accounts', to: '/m/a' }] },
      ],
    },
  ]
  it('closes every other main menu', () => {
    const open = toggleGroup(tree, { Case: true }, 'Invoice', false)
    expect(open).toMatchObject({ Case: false, Invoice: true, Maintenance: false, 'Maintenance/Security': false })
  })
  it('keeps the menu a sub-menu sits in open and closes its other sub-menus', () => {
    const open = toggleGroup(tree, { Maintenance: true, 'Maintenance/Accounts': true }, 'Maintenance/Security', false)
    expect(open).toMatchObject({ Case: false, Invoice: false, Maintenance: true, 'Maintenance/Security': true, 'Maintenance/Accounts': false })
  })
  it('leaves the sub-menus of the menu opened to the page shown, and closing closes only the group', () => {
    expect(toggleGroup(tree, { 'Maintenance/Security': true }, 'Maintenance', false)).not.toHaveProperty('Maintenance/Security')
    expect(toggleGroup(tree, { Case: true, Invoice: true }, 'Invoice', true)).toEqual({ Case: true, Invoice: false })
  })
})

describe('the menu trail', () => {
  it('names the menu, sub-menu and item of a screen, and nothing for a screen not in the menu', () => {
    expect(menuTrail('/membership/enquiry', menuSections)).toEqual(['Membership', 'Enquiry'])
    expect(menuTrail('/maintenance/security/department', menuSections)).toEqual(['Maintenance', 'Security', 'Department'])
    expect(menuTrail('/nowhere', menuSections)).toBeNull()
    expect(menuTrail('/worksheet/registration', menuSections)).toEqual(['Worksheet', 'WS Registration'])
    expect(menuTrail('/worksheet/tracking', menuSections)).toEqual(['Worksheet', 'WS Tracking'])
    expect(menuTrail('/posting/invoice-hospital', menuSections)).toEqual(['Posting', 'Hospital Invoice'])
  })
})

describe('the menu panel', () => {
  const tree: MenuNode[] = [
    { kind: 'group', label: 'Case', children: [{ kind: 'link', label: 'Enquiry', to: '/case/enquiry' }] },
    { kind: 'group', label: 'Payment', children: [], disabled: true },
    { kind: 'group', label: 'Maintenance', children: [{ kind: 'link', label: 'Plan', to: '/maintenance/plan' }] },
  ]

  it('names the main menu that holds the page shown, for the Menu frame and the highlight', () => {
    expect(menuOf(tree, '/maintenance/plan')).toBe('Maintenance')
    expect(menuOf(tree, '/case/enquiry/1')).toBe('Case')
    expect(menuOf(tree, '/main-menu')).toBeNull()
  })

  it('says what the three lines do', () => {
    expect(menuButtonLabel(true)).toBe('Hide menu')
    expect(menuButtonLabel(false)).toBe('Show menu')
  })
})
