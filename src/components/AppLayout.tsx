import { ExportJobs } from './ExportJobs'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { createRoutesFromChildren, matchRoutes, Navigate, NavLink, Routes, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/access'
import { HomePage, MainMenuPage } from '../pages/HomePage'
import { ThemeSwitcher } from '../theme/ThemeSwitcher'
import { Icon } from './icons'
import { ErrorBoundary } from './ErrorBoundary'
import { HelpPanel } from './HelpPanel'
import { NotifyHost } from './notify'
import { containsRoute, menuButtonLabel, menuOf, menuSections, menuTrail, toggleGroup, visibleMenu } from './menu'
import type { MenuNode } from './menu'
import { closeTab, HOME_PATH, MAIN_MENU_PATH, openTab, tabTitle } from './pageTabs'
import type { PageTab } from './pageTabs'
import { ScreenTabContext } from './screenTab'
import { useIdle, useMenuFit, usePageKeys, usePanelZoom, ZOOM_STEPS } from './shellHooks'
import { useDragScroll } from './dragScroll'
import { useFullScreen } from './fullScreen'

const storageKey = 'genisis.menu'
const tabsKey = 'genisis.tabs'

interface MenuState {
  /** Sub-menus of the Menu frame the user opened or closed, by path; the others follow the page shown. */
  open: Record<string, boolean>
  /** The menu panel is hidden (the hamburger in the top bar). */
  hidden: boolean
  /** The list of main menus is closed (Main Menu toggles it). */
  mainClosed?: boolean
}

interface TabsState {
  tabs: PageTab[]
  used: string[]
}

function loadMenuState(): MenuState {
  try {
    return { open: {}, hidden: false, ...(JSON.parse(localStorage.getItem(storageKey) ?? '{}') as Partial<MenuState>) }
  } catch {
    return { open: {}, hidden: false }
  }
}

/** The tabs open before the page was reloaded (their screens start afresh). */
function loadTabs(): TabsState {
  try {
    const saved = JSON.parse(sessionStorage.getItem(tabsKey) ?? '{}') as Partial<TabsState>
    return { tabs: Array.isArray(saved.tabs) ? saved.tabs : [], used: Array.isArray(saved.used) ? saved.used : [] }
  } catch {
    return { tabs: [], used: [] }
  }
}

function saveTabs(state: TabsState) {
  try {
    sessionStorage.setItem(tabsKey, JSON.stringify(state))
  } catch {
    // storage unavailable: the tabs last until the page is reloaded
  }
}

/**
 * The application frame, laid out like Genesis FIS: the coloured top bar, the menu of the desktop's top menus down the left, and the page. The Home page
 * stands on its own (no menu); every screen opened from the menu gets a tab above the page and keeps its state until its tab is closed.
 * Menu (Amendment No. 14): the three lines show or hide the menu panel; Main Menu opens or closes the list of main menus; clicking a main menu opens the
 * Menu frame beside the panel with only that menu's screens. The frame lies over the page and closes when a screen is chosen, on Escape, on a click elsewhere
 * or when the main menu is clicked again. A menu or sub-menu the user has no right to any screen of is greyed out.
 */
export function AppLayout({ pages }: { pages: ReactNode }) {
  const { session, logout, hasAccess } = useAuth()
  const location = useLocation()
  const { pathname } = location
  const navigate = useNavigate()
  const [state, setState] = useState(loadMenuState)
  const [narrow, setNarrow] = useState(() => window.matchMedia?.('(max-width: 900px)').matches === true)
  // On a narrow screen the menu lies over the page: it is open for the page it was opened on, so choosing a page closes it.
  const [drawerFor, setDrawerFor] = useState<string | null>(null)
  const drawerOpen = drawerFor === pathname
  const setDrawerOpen = (open: boolean) => setDrawerFor(open ? pathname : null)
  const tree = visibleMenu(menuSections, hasAccess)
  const menuRef = useRef<HTMLElement>(null)
  const frameRef = useRef<HTMLElement>(null)
  // The main menu whose screens the Menu frame shows, or null when the frame is closed.
  const [frame, setFrame] = useState<string | null>(null)
  const { zoom, change: changeZoom, reset: resetZoom } = usePanelZoom(menuRef)
  const contentRef = useRef<HTMLElement>(null)
  useDragScroll(contentRef)
  usePageKeys(contentRef)
  const fullScreen = useFullScreen()

  const routes = useMemo(() => createRoutesFromChildren(pages), [pages])
  const onHome = pathname === HOME_PATH
  const onMainMenu = pathname === MAIN_MENU_PATH
  const isScreen = !onHome && !onMainMenu && (matchRoutes(routes, pathname)?.length ?? 0) > 0

  // The open tabs follow the address: going to a screen opens its tab (or brings it forward, keeping the screen's own search).
  const [tabState, setTabState] = useState(loadTabs)
  const url = pathname + location.search
  const [seenUrl, setSeenUrl] = useState<string | null>(null)
  if (isScreen && seenUrl !== url) {
    setSeenUrl(url)
    setTabState(openTab(tabState.tabs, tabState.used, pathname, url))
  }
  useEffect(() => saveTabs(tabState), [tabState])
  const tabs = tabState.tabs.some((t) => t.path === pathname) || !isScreen ? tabState.tabs : [...tabState.tabs, { path: pathname, url }]
  const activePath = isScreen ? pathname : null

  const save = (next: MenuState) => {
    setState(next)
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
    } catch {
      // storage unavailable: keep the menu as it is for this page
    }
  }

  useEffect(() => {
    const query = window.matchMedia?.('(max-width: 900px)')
    if (!query) return
    const onChange = (e: MediaQueryListEvent) => setNarrow(e.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  // Help: the top bar's Help button, or F1 anywhere.
  const [helpOpen, setHelpOpen] = useState(false)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'F1' || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return
      e.preventDefault()
      setHelpOpen(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Ten minutes without any activity: back to the Home page (the open tabs stay).
  useIdle(() => navigate(HOME_PATH), !onHome)

  const menuShown = !onHome && (narrow ? drawerOpen : !state.hidden)
  // The menu is drawn at its chosen size, or smaller when its list would not fit the window's height (a short window or a large browser zoom).
  const menuZoom = useMenuFit(menuRef, zoom.menu, menuShown, tree.length)
  const frameShown = menuShown && frame !== null
  const mainOpen = !state.mainClosed
  // The three lines: hide the menu panel, or show it with the main menus listed and no sub-menu open.
  const toggleMenu = () => {
    setFrame(null)
    if (menuShown) {
      if (narrow) setDrawerOpen(false)
      else save({ ...state, hidden: true })
    } else {
      save({ ...state, hidden: narrow ? state.hidden : false, mainClosed: false, open: {} })
      if (narrow) setDrawerOpen(true)
      menuRef.current?.scrollTo({ top: 0 })
    }
  }

  /** Main Menu: opens or closes the list of main menus, closing any sub-menu; with no screen open it shows the Main Menu page. */
  const topLevel = () => {
    setFrame(null)
    save({ ...state, mainClosed: mainOpen, open: {} })
    menuRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
    if (!activePath) navigate(MAIN_MENU_PATH)
  }

  /** A main menu clicked: its Menu frame opens (with its sub-menus as the page shown leaves them), or closes when it is open. */
  const openFrame = (label: string) => {
    if (frame === label) return setFrame(null)
    save({ ...state, open: {} })
    setFrame(label)
  }

  // The Menu frame closes on Escape and on a click outside the frame and the menu panel.
  useEffect(() => {
    if (!frameShown) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFrame(null)
    }
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node
      if (frameRef.current?.contains(target) || menuRef.current?.contains(target)) return
      setFrame(null)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('mousedown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('mousedown', onDown)
    }
  }, [frameShown])

  const close = (path: string) => {
    const next = closeTab(tabState.tabs, tabState.used, path)
    setTabState({ tabs: next.tabs, used: next.used })
    if (path === activePath) navigate(next.next)
  }

  const closeAll = () => {
    setTabState({ tabs: [], used: [] })
    navigate(MAIN_MENU_PATH)
  }

  /** Enter Main Menu (on the Home page): back to the screen last used, or the Main Menu when none is open. */
  const enter = () => {
    const last = [...tabState.used]
      .reverse()
      .map((p) => tabState.tabs.find((t) => t.path === p))
      .find(Boolean)
    navigate(last?.url ?? MAIN_MENU_PATH)
  }

  const signOut = () => {
    saveTabs({ tabs: [], used: [] })
    logout()
  }

  const noRights = 'You have no rights to any screen of this menu'
  /** One entry of the Menu frame: a screen (choosing it closes the frame) or a sub-menu that opens in place. */
  const render = (node: MenuNode, path: string, depth: number) => {
    if (node.kind === 'link') {
      return (
        <NavLink
          key={path}
          to={tabs.find((t) => t.path === node.to)?.url ?? node.to}
          end
          className={`menu-link depth-${depth}${node.divider ? ' menu-divider' : ''}`}
          onClick={() => setFrame(null)}
        >
          {node.label}
        </NavLink>
      )
    }
    // A fixed heading (Accounts & Finance > MCO Fee Billing, Finance): a label over its screens, always open.
    if (node.heading) {
      return (
        <div key={path} className={`menu-heading-group depth-${depth}`} role="group" aria-label={node.label}>
          <div className={node.disabled ? 'menu-heading no-rights' : 'menu-heading'} title={node.disabled ? noRights : undefined}>
            {node.label}
          </div>
          {!node.disabled && <div className="menu-children">{node.children.map((c) => render(c, `${path}/${c.label}`, depth + 1))}</div>}
        </div>
      )
    }
    if (node.disabled) {
      return (
        <div key={path} className={`menu-group depth-${depth}`}>
          <button type="button" className="menu-group-head no-rights" disabled title={noRights}>
            <span>{node.label}</span>
          </button>
        </div>
      )
    }
    const isOpen = state.open[path] ?? containsRoute(node, pathname)
    return (
      <div key={path} className={`menu-group depth-${depth}`}>
        <button
          type="button"
          className="menu-group-head"
          aria-expanded={isOpen}
          onClick={() => save({ ...state, open: toggleGroup(tree, state.open, path, isOpen) })}
        >
          <span>{node.label}</span>
          <Icon name={isOpen ? 'chevUp' : 'chevDown'} size={16} />
        </button>
        {isOpen && <div className="menu-children">{node.children.map((c) => render(c, `${path}/${c.label}`, depth + 1))}</div>}
      </div>
    )
  }

  if (!onHome && !onMainMenu && !isScreen) return <Navigate to={HOME_PATH} replace />

  const shellStyle = { '--menu-zoom': menuZoom } as CSSProperties
  const current = menuOf(tree, pathname)
  const frameNode = tree.find((n) => n.kind === 'group' && n.label === frame)
  const zoomed = (z: number) => (z === 1 ? undefined : { zoom: z })

  return (
    <div className={`shell${menuShown ? '' : ' menu-hidden'}${narrow ? ' narrow' : ''}${onHome ? ' home' : ''}`} style={shellStyle}>
      <header className="appbar">
        {!onHome && (
          <button
            type="button"
            className="icon-button"
            onClick={toggleMenu}
            aria-label={menuButtonLabel(menuShown)}
            title={menuButtonLabel(menuShown)}
            aria-expanded={menuShown}
            aria-controls="app-menu"
          >
            <Icon name="menu" />
          </button>
        )}
        <span className="appbar-title">Genesis</span>
        <span className="appbar-subtitle">TPA Management system</span>
        <span className="spacer" />
        {!onHome && (
          <span className="zoom-control" role="group" aria-label="Page size">
            <button
              type="button"
              className="zoom-pill zoom-step"
              onClick={() => changeZoom('page', -1)}
              disabled={zoom.page <= ZOOM_STEPS[0]}
              aria-label="Smaller (Ctrl -)"
              title="Smaller (Ctrl -)"
            >
              −
            </button>
            <button type="button" className="zoom-pill" onClick={() => resetZoom('page')} title="Size of the screen. Click to go back to 100% (Ctrl 0).">
              {Math.round(zoom.page * 100)}%
            </button>
            <button
              type="button"
              className="zoom-pill zoom-step"
              onClick={() => changeZoom('page', 1)}
              disabled={zoom.page >= ZOOM_STEPS[ZOOM_STEPS.length - 1]}
              aria-label="Larger (Ctrl +)"
              title="Larger (Ctrl +)"
            >
              +
            </button>
          </span>
        )}
        {zoom.menu !== 1 && (
          <button
            type="button"
            className="zoom-pill"
            onClick={() => resetZoom('menu')}
            title={`Menu text size. Click to go back to 100% (Ctrl 0 over the menu).${menuZoom < zoom.menu ? ` Drawn at ${Math.round(menuZoom * 100)}% so the whole menu fits the window.` : ''}`}
          >
            Menu {Math.round(zoom.menu * 100)}%
          </button>
        )}
        <NavLink to={HOME_PATH} end className="appbar-home" title="Home page">
          <Icon name="home" />
          <span>Home</span>
        </NavLink>
        {fullScreen.supported && (
          <button
            type="button"
            className="icon-button appbar-fullscreen"
            onClick={fullScreen.toggle}
            aria-pressed={fullScreen.on}
            aria-label={fullScreen.on ? 'Leave full screen' : 'Full screen'}
            title={fullScreen.on ? 'Leave full screen (Esc): show the browser bars again' : 'Full screen: hide the browser tabs, address and bookmark bars'}
          >
            <Icon name={fullScreen.on ? 'shrink' : 'expand'} />
          </button>
        )}
        <ExportJobs />
        <ThemeSwitcher />
        <span className="appbar-user">{session?.user.userName}</span>
        <button type="button" className="appbar-help" onClick={() => setHelpOpen(true)} title="Help (F1)" aria-haspopup="dialog">
          <Icon name="help" />
          <span>Help</span>
        </button>
        <button type="button" className="appbar-logout" onClick={signOut}>
          Logout
        </button>
      </header>
      {narrow && drawerOpen && <div className="menu-scrim" onClick={() => setDrawerOpen(false)} aria-hidden="true" />}
      <nav id="app-menu" ref={menuRef} className="app-menu" aria-label="Main menu" hidden={!menuShown} style={zoomed(menuZoom)}>
        <div className="menu-home-bar">
          <button
            type="button"
            className={`menu-link depth-0 menu-home${onMainMenu ? ' active' : ''}`}
            onClick={topLevel}
            aria-expanded={mainOpen}
            title={mainOpen ? 'Close the list of main menus' : 'Open the list of main menus'}
          >
            <span>Main Menu</span>
            <Icon name={mainOpen ? 'chevUp' : 'chevDown'} size={16} />
          </button>
        </div>
        {mainOpen &&
          tree.map((n) =>
            n.kind === 'group' && n.disabled ? (
              <button key={n.label} type="button" className="menu-group-head menu-main no-rights" disabled title={noRights}>
                <span>{n.label}</span>
              </button>
            ) : (
              <button
                key={n.label}
                type="button"
                className={`menu-group-head menu-main${frame === n.label ? ' open' : ''}${current === n.label ? ' current' : ''}`}
                aria-expanded={frame === n.label}
                aria-controls="menu-frame"
                onClick={() => openFrame(n.label)}
              >
                <span>{n.label}</span>
                <Icon name="chevRight" size={16} />
              </button>
            ),
          )}
      </nav>
      {frameShown && frameNode && frameNode.kind === 'group' && (
        <aside id="menu-frame" ref={frameRef} className="menu-frame" aria-label="Menu" style={zoomed(menuZoom)}>
          <div className="menu-frame-title">
            <span>Menu</span>
            <button type="button" className="page-tab-close" aria-label="Close the menu frame" title="Close" onClick={() => setFrame(null)}>
              <Icon name="close" size={14} />
            </button>
          </div>
          <button type="button" className="menu-group-head" aria-expanded onClick={() => setFrame(null)} title="Close the menu frame">
            <span>{frameNode.label}</span>
            <Icon name="chevUp" size={16} />
          </button>
          <div className="menu-children">{frameNode.children.map((c) => render(c, `${frameNode.label}/${c.label}`, 1))}</div>
        </aside>
      )}
      <main className="content" ref={contentRef}>
        {onHome && <HomePage onEnter={enter} />}
        {!onHome && tabs.length > 0 && (
          <div className="page-tabs" role="tablist" aria-label="Open screens">
            <div className="page-tabs-list">
              {tabs.map((t) => (
                <div key={t.path} className={`page-tab${t.path === activePath ? ' active' : ''}`}>
                  <NavLink to={t.url} role="tab" aria-selected={t.path === activePath} className="page-tab-link" title={tabTitle(t.path, menuSections)}>
                    {tabTitle(t.path, menuSections)}
                  </NavLink>
                  <button
                    type="button"
                    className="page-tab-close"
                    aria-label={`Close ${tabTitle(t.path, menuSections)}`}
                    title="Close"
                    onClick={() => close(t.path)}
                  >
                    <Icon name="close" size={14} />
                  </button>
                </div>
              ))}
            </div>
            <button type="button" className="link page-tabs-close-all" onClick={closeAll}>
              Close All Tabs
            </button>
          </div>
        )}
        {onMainMenu && (
          <div className="tab-panel" style={zoomed(zoom.page)}>
            <MainMenuPage />
          </div>
        )}
        {tabs.map((t) => (
          <div key={t.path} className="tab-panel" role="tabpanel" hidden={t.path !== activePath} style={zoomed(zoom.page)}>
            <ErrorBoundary resetKey={t.path}>
              <ScreenTabContext.Provider value={{ close: () => close(t.path) }}>
                <Routes location={t.path === activePath ? location : t.url}>{pages}</Routes>
              </ScreenTabContext.Provider>
            </ErrorBoundary>
          </div>
        ))}
      </main>
      {helpOpen && (
        <HelpPanel
          context={{
            title: activePath ? tabTitle(activePath, menuSections) : onHome ? 'Home' : 'Main Menu',
            trail: activePath ? menuTrail(activePath, menuSections) : null,
          }}
          onClose={() => setHelpOpen(false)}
        />
      )}
      <NotifyHost />
    </div>
  )
}
