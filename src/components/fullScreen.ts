import { useCallback, useEffect, useState } from 'react'

/**
 * Full screen (Mr. Paul: "toggle open and close all the Google bars at the top so that we can use the app in full"): a page cannot remove the
 * browser's tabs, address and bookmark bars, but the browser's full-screen mode hides them all. On again from the app bar; off from it or with Esc.
 */
export function useFullScreen() {
  const supported = typeof document !== 'undefined' && !!document.documentElement.requestFullscreen && document.fullscreenEnabled !== false
  const [on, setOn] = useState(() => typeof document !== 'undefined' && !!document.fullscreenElement)
  useEffect(() => {
    const changed = () => setOn(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', changed)
    return () => document.removeEventListener('fullscreenchange', changed)
  }, [])
  const toggle = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void document.documentElement.requestFullscreen().catch(() => undefined)
  }, [])
  return { supported, on, toggle }
}
