import { describe, expect, it } from 'vitest'
import { closeTab, MAIN_MENU_PATH, MAX_TABS, openTab, tabTitle } from './pageTabs'
import { menuSections } from './menu'

describe('the page tabs', () => {
  it('names a tab after its menu item, adding the menu when the item alone does not say it', () => {
    expect(tabTitle('/membership/enquiry', menuSections)).toBe('Membership Enquiry')
    expect(tabTitle('/case/enquiry', menuSections)).toBe('Case Enquiry')
    expect(tabTitle('/worksheet/enquiry', menuSections)).toBe('Worksheet Enquiry')
    expect(tabTitle('/worksheet/send-to-accounts', menuSections)).toBe('Worksheet Send to A/C')
    expect(tabTitle('/posting/invoice-hospital', menuSections)).toBe('Posting Hospital Invoice')
    expect(tabTitle('/somewhere/pay-claim', menuSections)).toBe('Somewhere Pay Claim')
  })

  it('adds a tab once per screen and keeps the address a screen last showed', () => {
    let s = openTab([], [], '/case/enquiry', '/case/enquiry')
    s = openTab(s.tabs, s.used, '/membership/enquiry', '/membership/enquiry')
    s = openTab(s.tabs, s.used, '/case/enquiry', '/case/enquiry?cas=AC1')
    expect(s.tabs).toEqual([
      { path: '/case/enquiry', url: '/case/enquiry?cas=AC1' },
      { path: '/membership/enquiry', url: '/membership/enquiry' },
    ])
    expect(s.used).toEqual(['/membership/enquiry', '/case/enquiry'])
  })

  it('closes the tab used longest ago when too many are open', () => {
    let s = { tabs: [] as { path: string; url: string }[], used: [] as string[] }
    for (let i = 0; i <= MAX_TABS; i++) s = openTab(s.tabs, s.used, `/p${i}`, `/p${i}`)
    expect(s.tabs).toHaveLength(MAX_TABS)
    expect(s.tabs[0].path).toBe('/p1')
    expect(s.tabs.at(-1)!.path).toBe(`/p${MAX_TABS}`)
  })

  it('shows the tab used before the one closed, or the Main Menu when none is left', () => {
    let s = openTab([], [], '/a', '/a?x=1')
    s = openTab(s.tabs, s.used, '/b', '/b')
    s = openTab(s.tabs, s.used, '/c', '/c')
    s = openTab(s.tabs, s.used, '/a', '/a?x=1')
    const closed = closeTab(s.tabs, s.used, '/a')
    expect(closed.next).toBe('/c')
    expect(closed.tabs.map((t) => t.path)).toEqual(['/b', '/c'])
    expect(closeTab([{ path: '/a', url: '/a' }], ['/a'], '/a').next).toBe(MAIN_MENU_PATH)
  })
})
