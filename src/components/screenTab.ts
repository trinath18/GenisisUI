import { createContext, useContext } from 'react'
import { useNavigate } from 'react-router-dom'
import { MAIN_MENU_PATH } from './pageTabs'

/** What a screen knows about the tab it is shown in (AppLayout provides one per tab). */
export interface ScreenTab {
  /** Closes the screen's tab; the tab used before it comes forward, or the Main Menu. */
  close: () => void
}

export const ScreenTabContext = createContext<ScreenTab | null>(null)

/** The screen's Close / Exit button: closes its tab (outside a tab, goes to the Main Menu). */
export function useCloseScreen(): () => void {
  const tab = useContext(ScreenTabContext)
  const navigate = useNavigate()
  return tab ? tab.close : () => navigate(MAIN_MENU_PATH)
}
