import { useCallback, useEffect, useRef, useState } from 'react'
import { DEFAULT_STATE_ID, STATES, findState } from './states'
import { DeliveryWidget } from './components/DeliveryWidget'
import { StateSwitcher } from './components/StateSwitcher'
import { MobileStateNav } from './components/MobileStateNav'

function idFromUrl(): string {
  const id = new URLSearchParams(window.location.search).get('state')
  return findState(id) ? id! : DEFAULT_STATE_ID
}

export default function App() {
  const [activeId, setActiveId] = useState(idFromUrl)
  const retryTimer = useRef<number | undefined>(undefined)
  const state = findState(activeId)!

  const select = useCallback((id: string) => {
    window.clearTimeout(retryTimer.current)
    setActiveId(id)
  }, [])

  // Keep ?state= in sync so a link can point at a specific state.
  useEffect(() => {
    const url = new URL(window.location.href)
    if (url.searchParams.get('state') !== activeId) {
      url.searchParams.set('state', activeId)
      window.history.replaceState(null, '', url)
    }
  }, [activeId])

  useEffect(() => {
    const onPop = () => setActiveId(idFromUrl())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  // ↑/↓ or ←/→ move through the states (except while the chart has focus: there ←/→ move the day).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return
      const t = e.target as HTMLElement | null
      if (t?.closest('.chart, input, textarea, select, [contenteditable="true"]')) return
      const dir = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0
      if (!dir) return
      e.preventDefault()
      setActiveId((cur) => {
        const i = STATES.findIndex((s) => s.id === cur)
        return STATES[(i + dir + STATES.length) % STATES.length].id
      })
      window.clearTimeout(retryTimer.current)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Error → Try again: show Loading for ~1.2s, then Mid-flight.
  const retry = useCallback(() => {
    setActiveId('loading')
    window.clearTimeout(retryTimer.current)
    retryTimer.current = window.setTimeout(() => setActiveId(DEFAULT_STATE_ID), 1200)
  }, [])

  useEffect(() => () => window.clearTimeout(retryTimer.current), [])

  const index = STATES.indexOf(state) + 1

  return (
    <div className="page">
      <StateSwitcher activeId={activeId} onSelect={select} />
      <MobileStateNav activeId={activeId} onSelect={select} />
      <main className="stage">
        {/* The widget keeps its fixed 700px design; on narrow screens it scrolls sideways. */}
        <div className="widget-scroll">
          <DeliveryWidget state={state} onRetry={retry} />
        </div>
        <div className="caption" aria-live="polite">
          <h1>
            {index}. {state.name}
          </h1>
          <p>{state.description}</p>
        </div>
      </main>
    </div>
  )
}
