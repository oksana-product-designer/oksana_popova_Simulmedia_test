import { GROUPS, STATES } from '../states'

interface Props {
  activeId: string
  onSelect: (id: string) => void
}

export function StateSwitcher({ activeId, onSelect }: Props) {
  return (
    <nav className="switcher" aria-label="Widget states">
      <div className="switcher-head">
        <p className="switcher-title">Campaign delivery widget</p>
        <p className="switcher-sub">
          16 states. Use <kbd>↑</kbd> <kbd>↓</kbd> or <kbd>←</kbd> <kbd>→</kbd> to switch.
        </p>
      </div>
      {GROUPS.map((group) => (
        <div className="switcher-group" key={group}>
          <h2>{group}</h2>
          <ul>
            {STATES.map((s, i) =>
              s.group === group ? (
                <li key={s.id}>
                  <button
                    type="button"
                    className="switcher-item"
                    aria-current={s.id === activeId}
                    onClick={() => onSelect(s.id)}
                  >
                    <span className="n">{i + 1}</span>
                    <span>{s.name}</span>
                  </button>
                </li>
              ) : null,
            )}
          </ul>
        </div>
      ))}
    </nav>
  )
}
