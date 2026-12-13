import { useEffect, useState } from 'react'

export const FADE_MS = 220

export interface PresenceItem<T> {
  key: string
  value: T
  leaving: boolean
}

/**
 * Keeps the previous value around for FADE_MS after `key` changes,
 * so the old and new versions can cross-fade.
 */
export function usePresence<T>(key: string, value: T): PresenceItem<T>[] {
  const [items, setItems] = useState<PresenceItem<T>[]>([{ key, value, leaving: false }])
  const current = items[items.length - 1]

  if (current.key !== key) {
    // Key changed: mark the rest as leaving, add the new one (render-phase state update).
    setItems([
      ...items.filter((i) => i.key !== key).map((i) => ({ ...i, leaving: true })),
      { key, value, leaving: false },
    ])
  }

  useEffect(() => {
    if (!items.some((i) => i.leaving)) return
    const t = window.setTimeout(() => setItems((prev) => prev.filter((i) => !i.leaving)), FADE_MS)
    return () => window.clearTimeout(t)
  }, [items])

  // Always render the latest value for the current key.
  return items.map((i) => (i.key === key && !i.leaving ? { ...i, value } : i))
}
