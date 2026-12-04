import { useAuth } from '../auth/access'

/** The Home page: shown on its own (no menu) after login, when Home is clicked and after ten minutes without activity. */
export function HomePage({ onEnter }: { onEnter: () => void }) {
  return (
    <section className="home-page">
      <div className="home-badge" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="64" height="64" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" />
        </svg>
      </div>
      <div className="home-banner">
        <span className="home-banner-title">Genisis</span>
        <span className="home-banner-subtitle">TPA Management system</span>
      </div>
      <button type="button" className="home-enter" onClick={onEnter} autoFocus>
        Enter Main Menu
      </button>
    </section>
  )
}

/** The Main Menu with no screen open: the menu on the left, and only the welcome bar here. */
export function MainMenuPage() {
  const { session } = useAuth()
  return (
    <section>
      <h2>Welcome, {session?.user.userName}</h2>
    </section>
  )
}

export function NotMigratedPage({
  title,
  message = 'This screen has not been migrated yet.',
}: {
  title: string
  message?: string
}) {
  return (
    <section>
      <h2>{title}</h2>
      <p className="muted">{message}</p>
    </section>
  )
}
