import { GROUPS, STATES } from '../states'

interface Props {
  activeId: string
  onSelect: (id: string) => void
}

/**
 * Compact state navigation for narrow screens: previous / picker / next in a sticky top bar.
 * The picker is a native <select> laid over a custom label, so phones show their own list UI.
 */
export function MobileStateNav({ activeId, onSelect }: Props) {
  const i = STATES.findIndex((s) => s.id === activeId)
  const state = STATES[i]
  const step = (dir: number) => onSelect(STATES[(i + dir + STATES.length) % STATES.length].id)

  return (
    <nav className="mnav" aria-label="Widget states">
      <button type="button" className="mnav-step" onClick={() => step(-1)} aria-label="Previous state">
        <Chevron dir="left" />
      </button>

      <div className="mnav-picker">
        <span className="mnav-label" aria-hidden="true">
          <span className="mnav-group">
            {state.group} · <span className="mnav-count">{i + 1}/{STATES.length}</span>
          </span>
          <span className="mnav-name">
            <span className="mnav-name-text">
              {i + 1}. {state.name}
            </span>
            <Chevron dir="down" />
          </span>
        </span>
        <select
          className="mnav-select"
          value={activeId}
          onChange={(e) => onSelect(e.target.value)}
          aria-label="Widget state"
        >
          {GROUPS.map((group) => (
            <optgroup key={group} label={group}>
              {STATES.map((s, n) =>
                s.group === group ? (
                  <option key={s.id} value={s.id}>
                    {n + 1}. {s.name}
                  </option>
                ) : null,
              )}
            </optgroup>
          ))}
        </select>
      </div>

      <button type="button" className="mnav-step" onClick={() => step(1)} aria-label="Next state">
        <Chevron dir="right" />
      </button>
    </nav>
  )
}

function Chevron({ dir }: { dir: 'left' | 'right' | 'down' }) {
  const d = { left: 'M10 3 5 8l5 5', right: 'm6 3 5 5-5 5', down: 'm4 6 4 4 4-4' }[dir]
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d={d} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
