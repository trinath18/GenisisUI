// The screens the user has open, shown as tabs above the page (like the desktop's MDI windows): opening a screen from the menu adds a tab or brings its
// tab forward, each tab keeps its screen as it was left, and the tabs stay until the user closes them (one by one or with Close All Tabs).

import type { MenuSection } from './menu'

/** One open screen: its path (the tab's identity) and the full address it was last shown at (path plus search). */
export interface PageTab {
  path: string
  url: string
}

/** The screens that are not tabs: the Home page and the Main Menu. */
export const HOME_PATH = '/'
export const MAIN_MENU_PATH = '/main-menu'

/** How many screens may be open at once; opening one more closes the one used longest ago. */
export const MAX_TABS = 15

/** The tab's caption: the menu item's name, prefixed with its menu when the name alone does not say it ("Membership Enquiry", "Worksheet Enquiry"). */
export function tabTitle(path: string, sections: MenuSection[]): string {
  for (const section of sections) {
    const item = section.items.find((i) => i.to === path)
    if (!item) continue
    if (item.tab) return item.tab
    const first = section.label.split(' ')[0].toLowerCase()
    return item.label.toLowerCase().includes(first) ? item.label : `${section.label} ${item.label}`
  }
  // A screen reached other than from the menu: its address in words ("/case/pay-claim" → "Case Pay Claim").
  return (
    path
      .split('/')
      .filter(Boolean)
      .flatMap((part) => part.split('-'))
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ') || 'Page'
  )
}

/**
 * The tabs after the user went to `url`: its tab is updated (a screen that changes its own search keeps its tab) or added at the end. `used` lists the
 * paths from the one used longest ago to the current one; when there are more than MAX_TABS, the one used longest ago is closed.
 */
export function openTab(tabs: PageTab[], used: string[], path: string, url: string): { tabs: PageTab[]; used: string[] } {
  const nextUsed = [...used.filter((p) => p !== path), path]
  const known = tabs.some((t) => t.path === path)
  let next = known ? tabs.map((t) => (t.path === path ? { path, url } : t)) : [...tabs, { path, url }]
  let trimmed = nextUsed
  while (next.length > MAX_TABS) {
    const oldest = trimmed.find((p) => p !== path && next.some((t) => t.path === p)) ?? next.find((t) => t.path !== path)!.path
    next = next.filter((t) => t.path !== oldest)
    trimmed = trimmed.filter((p) => p !== oldest)
  }
  return { tabs: next, used: trimmed }
}

/** The tabs after closing one, and the address to show next when it was the one shown: the tab used before it, or the Main Menu. */
export function closeTab(tabs: PageTab[], used: string[], path: string): { tabs: PageTab[]; used: string[]; next: string } {
  const rest = tabs.filter((t) => t.path !== path)
  const restUsed = used.filter((p) => p !== path)
  const previous = [...restUsed].reverse().find((p) => rest.some((t) => t.path === p))
  return { tabs: rest, used: restUsed, next: rest.find((t) => t.path === previous)?.url ?? MAIN_MENU_PATH }
}
