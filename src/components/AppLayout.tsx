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
import { anyGroupOpen, containsRoute, menuButtonLabel, menuButtonStep, menuSections, menuTrail, visibleMenu } from './menu'
import type { MenuNode } from './menu'
import { closeTab, HOME_PATH, MAIN_MENU_PATH, openTab, tabTitle } from './pageTabs'
import type { PageTab } from './pageTabs'
import { ScreenTabContext } from './screenTab'
import { useIdle, useMenuFit, usePanelZoom } from './shellHooks'

const storageKey = 'genisis.menu'
const tabsKey = 'genisis.tabs'

interface MenuState {
  /** Groups the user opened or closed, by path; the others follow the page shown. */
  open: Record<string, boolean>
  /** The menu panel is hidden (the hamburger in the top bar). */
  hidden: boolean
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

/** Every group of the menu, by the path the menu state keys it with. */
function groupPaths(nodes: MenuNode[], prefix = ''): string[] {
  return nodes.flatMap((n) => {
    if (n.kind !== 'group') return []
    const path = prefix ? `${prefix}/${n.label}` : n.label
    return [path, ...groupPaths(n.children, path)]
  })
}

/**
 * The application frame, laid out like Genesis FIS: the coloured top bar, the menu of the desktop's top menus down the left, and the page. The Home page
 * stands on its own (no menu); every screen opened from the menu gets a tab above the page and keeps its state until its tab is closed.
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
  const { zoom, reset: resetZoom } = usePanelZoom(menuRef)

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
  // The three lines: close every open group first (just the Main Menu), then hide the menu; shown again, it opens with every group closed.
  const allClosed = () => Object.fromEntries(groupPaths(tree).map((p) => [p, false]))
  const menuStep = menuButtonStep(menuShown, anyGroupOpen(tree, state.open, pathname))
  const toggleMenu = () => {
    if (menuStep === 'collapse') {
      save({ ...state, open: allClosed() })
      menuRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
    } else if (menuStep === 'hide') {
      if (narrow) setDrawerOpen(false)
      else save({ ...state, hidden: true })
    } else {
      save({ ...state, hidden: narrow ? state.hidden : false, open: allClosed() })
      if (narrow) setDrawerOpen(true)
    }
  }

  /** Main Menu: back to the top level of the menu, every group closed and the list scrolled to its top. */
  const topLevel = () => {
    save({ ...state, open: allClosed() })
    menuRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
    if (!activePath) navigate(MAIN_MENU_PATH)
  }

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

  const render = (node: MenuNode, path: string, depth: number) => {
    if (node.kind === 'link') {
      return (
        <NavLink key={path} to={tabs.find((t) => t.path === node.to)?.url ?? node.to} end className={`menu-link depth-${depth}`}>
          {node.label}
        </NavLink>
      )
    }
    const isOpen = state.open[path] ?? containsRoute(node, pathname)
    return (
      <div key={path} className={`menu-group depth-${depth}`}>
        <button type="button" className="menu-group-head" aria-expanded={isOpen} onClick={() => save({ ...state, open: { ...state.open, [path]: !isOpen } })}>
          <span>{node.label}</span>
          <Icon name={isOpen ? 'chevUp' : 'chevDown'} size={16} />
        </button>
        {isOpen && <div className="menu-children">{node.children.map((c) => render(c, `${path}/${c.label}`, depth + 1))}</div>}
      </div>
    )
  }

  if (!onHome && !onMainMenu && !isScreen) return <Navigate to={HOME_PATH} replace />

  const shellStyle = { '--menu-zoom': menuZoom } as CSSProperties
  const zoomed = (z: number) => (z === 1 ? undefined : { zoom: z })

  return (
    <div className={`shell${menuShown ? '' : ' menu-hidden'}${narrow ? ' narrow' : ''}${onHome ? ' home' : ''}`} style={shellStyle}>
      <header className="appbar">
        {!onHome && (
          <button
            type="button"
            className="icon-button"
            onClick={toggleMenu}
            aria-label={menuButtonLabel[menuStep]}
            title={menuButtonLabel[menuStep]}
            aria-expanded={menuShown}
            aria-controls="app-menu"
          >
            <Icon name="menu" />
          </button>
        )}
        <span className="appbar-title">Genesis</span>
        <span className="appbar-subtitle">TPA Management system</span>
        <span className="spacer" />
        {(['page', 'menu'] as const).map(
          (panel) =>
            zoom[panel] !== 1 && (
              <button
                key={panel}
                type="button"
                className="zoom-pill"
                onClick={() => resetZoom(panel)}
                title={`${panel === 'page' ? 'Page' : 'Menu'} text size. Click to go back to 100% (Ctrl 0 over the ${panel}).${
                  panel === 'menu' && menuZoom < zoom.menu ? ` Drawn at ${Math.round(menuZoom * 100)}% so the whole menu fits the window.` : ''
                }`}
              >
                {panel === 'page' ? 'Page' : 'Menu'} {Math.round(zoom[panel] * 100)}%
              </button>
            ),
        )}
        <NavLink to={HOME_PATH} end className="appbar-home" title="Home page">
          <Icon name="home" />
          <span>Home</span>
        </NavLink>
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
            title="Close every group and go to the top of the menu"
          >
            Main Menu
          </button>
        </div>
        {tree.map((n) => render(n, n.label, 0))}
      </nav>
      <main className="content">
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
            <button type="button" className="ghost page-tabs-close-all" onClick={closeAll}>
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
