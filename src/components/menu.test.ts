import { describe, expect, it } from 'vitest'
import { anyGroupOpen, containsRoute, menuButtonStep, menuSections, menuTrail, visibleMenu } from './menu'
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
    expect(labels(tree)).toEqual([{ Case: [{ 'Case Workflow': ['Registration'] }, 'Listing', { Exports: ['Case ASCII'] }] }])
  })

  it('shows everything to a user with every right, in the desktop top-menu order', () => {
    const tree = visibleMenu(menuSections, () => true)
    expect(tree.map((n) => n.label)).toEqual([
      'Membership',
      'Contribution Billing',
      'Case',
      'Invoice',
      'Worksheet',
      'Accounts & Tracking',
      'Authorize Claims',
      'Claim Bordx',
      'Finance',
      'Payment',
      'Receipt',
      'Posting',
      'Maintenance',
    ])
    const count = (nodes: MenuNode[]): number => nodes.reduce((n, c) => n + (c.kind === 'link' ? 1 : count(c.children)), 0)
    expect(count(tree)).toBe(107)
  })

  it('opens the group that holds the page shown', () => {
    const [caseGroup] = visibleMenu(sections, () => true)
    expect(containsRoute(caseGroup, '/case/enquiry')).toBe(true)
    expect(containsRoute(caseGroup, '/case/enquiry/123')).toBe(true)
    expect(containsRoute(caseGroup, '/case/enquiry-other')).toBe(false)
    expect(containsRoute(caseGroup, '/payment/x')).toBe(false)
  })
})

describe('the menu trail', () => {
  it('names the menu, sub-menu and item of a screen, and nothing for a screen not in the menu', () => {
    expect(menuTrail('/membership/enquiry', menuSections)).toEqual(['Membership', 'Enquiry'])
    expect(menuTrail('/maintenance/security/department', menuSections)).toEqual(['Maintenance', 'Security', 'Department'])
    expect(menuTrail('/nowhere', menuSections)).toBeNull()
    expect(menuTrail('/worksheet/registration', menuSections)).toEqual(['Worksheet', 'WS Registration'])
    expect(menuTrail('/worksheet/tracking', menuSections)).toEqual(['Accounts & Tracking', 'WS Tracking'])
    expect(menuTrail('/posting/invoice-hospital', menuSections)).toEqual(['Posting', 'Hospital Invoice'])
  })
})

describe('the menu button (three lines)', () => {
  const tree: MenuNode[] = [
    { kind: 'group', label: 'Case', children: [{ kind: 'link', label: 'Enquiry', to: '/case/enquiry' }] },
    { kind: 'group', label: 'Maintenance', children: [{ kind: 'link', label: 'Plan', to: '/maintenance/plan' }] },
  ]

  it('sees a group open when the user opened it or it holds the page shown', () => {
    expect(anyGroupOpen(tree, {}, '/home')).toBe(false)
    expect(anyGroupOpen(tree, { Case: true }, '/home')).toBe(true)
    expect(anyGroupOpen(tree, {}, '/maintenance/plan')).toBe(true)
    expect(anyGroupOpen(tree, { Maintenance: false }, '/maintenance/plan')).toBe(false)
  })

  it('closes the groups first, then hides the menu, then shows it again', () => {
    expect(menuButtonStep(true, true)).toBe('collapse')
    expect(menuButtonStep(true, false)).toBe('hide')
    expect(menuButtonStep(false, false)).toBe('show')
    expect(menuButtonStep(false, true)).toBe('show')
  })
})
