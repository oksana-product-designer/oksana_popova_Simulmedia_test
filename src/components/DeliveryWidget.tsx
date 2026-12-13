import { useId } from 'react'
import type { WidgetState } from '../states'
import { DeliveryChart } from './DeliveryChart'
import { Rich } from './Rich'
import { usePresence } from '../lib/usePresence'
import dashedDot from '../assets/icons/dashed-dot.svg'
import infoIcon from '../assets/icons/info.svg'
import trendingDown from '../assets/icons/trending-down.svg'
import alertIcon from '../assets/icons/alert.svg'
import swatchPostlogs from '../assets/icons/swatch-postlogs.svg'
import swatchAcr from '../assets/icons/swatch-acr.svg'
import swatchPlanned from '../assets/icons/swatch-planned.svg'
import swatchForecast from '../assets/icons/swatch-forecast.svg'
import './DeliveryWidget.css'

interface Props {
  state: WidgetState
  onRetry?: () => void
}

export function DeliveryWidget({ state, onRetry }: Props) {
  if (state.system === 'loading') return <LoadingWidget />
  const t = state.texts
  const isError = state.system === 'error'
  const paceClass = `tone-${state.tone}`

  return (
    <article className="widget" aria-label="Campaign delivery" aria-busy={false}>
      <div className="kpis">
        {/* Delivered */}
        <section className="kpi" aria-label="Impressions delivered">
          <p className="t-body muted">Impressions delivered</p>
          <div className="kpi-value">
            <Fade className={`t-num-xl ${isError ? 'muted' : 'ink'}`} text={t.dv} />
            {t.pv && <span className="t-num-m muted">{t.pv}</span>}
          </div>
          {t.pre && (
            <p className="kpi-line t-body muted">
              {!t.preNoDot && (
                <span className="dashed-dot" aria-hidden="true">
                  <img src={dashedDot} width={16} height={16} alt="" />
                </span>
              )}
              <Fade text={t.pre} rich />
            </p>
          )}
        </section>

        {/* Pace */}
        <section className="kpi" aria-label="Pace vs plan">
          <div className="kpi-label">
            <p className="t-body muted">Pace vs plan</p>
            <InfoTip />
          </div>
          <div className="kpi-value">
            <Fade className={`t-num-xl ${isError ? 'muted' : paceClass}`} text={t.pace} />
            {t.gap && <Fade className="t-num-m muted" text={t.gap} />}
          </div>
          {(t.st || t.sd) && (
            <div className="kpi-line kpi-status">
              {state.tone === 'neg' && (
                <img src={trendingDown} width={14} height={14} alt="" className="status-icon" />
              )}
              <span className="status-text">
                {t.st && (
                  <Fade
                    className={`t-body-strong ${state.tone === 'neg' ? 'tone-neg' : 'ink'}`}
                    text={t.st}
                  />
                )}
                {t.sd && <Fade className="t-body muted" text={t.sd} rich />}
              </span>
            </div>
          )}
        </section>
      </div>

      {isError ? (
        <ErrorPanel onRetry={onRetry} />
      ) : (
        <div className="chart-block">
          <DeliveryChart state={state} />
          <Legend state={state} />
        </div>
      )}

      {(t.f1 || t.f2) && (
        <footer className="widget-footer t-body muted">
          {t.f1 && <Fade text={t.f1} rich />}
          {t.f2 && <Fade text={t.f2} rich />}
        </footer>
      )}
    </article>
  )
}

/** Text that cross-fades when its content changes. */
function Fade({ text, className = '', rich }: { text: string | null; className?: string; rich?: boolean }) {
  const items = usePresence(text ?? '', text ?? '')
  if (text == null) return null
  return (
    <span className={`fade ${className}`}>
      {items.map((i) => (
        <span key={i.key} className={i.leaving ? 'fade-item leave' : 'fade-item enter'} aria-hidden={i.leaving || undefined}>
          {rich ? <Rich text={i.value} /> : i.value}
        </span>
      ))}
    </span>
  )
}

function InfoTip() {
  const id = useId()
  return (
    <span className="info-tip">
      <button type="button" className="info-btn" aria-describedby={id} aria-label="About pace">
        <img src={infoIcon} width={15} height={15} alt="" />
      </button>
      <span role="tooltip" id={id} className="info-bubble t-body">
        Pace = impressions delivered vs impressions planned by today.
      </span>
    </span>
  )
}

const LEGEND = [
  { label: 'Network post-logs', src: swatchPostlogs },
  { label: 'ACR (preliminary)', src: swatchAcr },
  { label: 'Planned', src: swatchPlanned },
  { label: 'Forecast', src: swatchForecast },
]

function Legend({ state }: { state: WidgetState }) {
  const items = usePresence(state.legendNote ?? '', state)
  return (
    <ul className="legend" aria-label="Legend">
      {LEGEND.map((l) => (
        <li key={l.label} className="legend-item">
          <img src={l.src} width={20} height={8} alt="" />
          <span className="t-body muted">{l.label}</span>
        </li>
      ))}
      {items.map(({ key, value: s, leaving }) =>
        s.legendNote ? (
          <li key={key} className={`legend-item legend-note ${leaving ? 'leave' : 'enter'}`}>
            {s.paused ? <PausedSwatch /> : s.revised ? <RevisedSwatch /> : <AcrReadingSwatch />}
            <span className="t-body muted">
              <Rich text={s.legendNote} />
            </span>
          </li>
        ) : null,
      )}
    </ul>
  )
}

/** Grey band: days with no delivery (Paused). Slightly stronger than the chart band, which sits on the future-zone tint. */
function PausedSwatch() {
  return (
    <svg width={20} height={12} viewBox="0 0 20 12" aria-hidden="true">
      <rect x={4} y={0} width={12} height={12} rx={2} fill="var(--planned)" fillOpacity={0.4} />
    </svg>
  )
}

/** Thin dashed blue line: the ACR reading over confirmed days (Sources disagree). */
function AcrReadingSwatch() {
  return (
    <svg width={20} height={8} viewBox="0 0 20 8" aria-hidden="true">
      <line x1={1} x2={19} y1={4} y2={4} stroke="var(--preliminary)" strokeWidth={1.5} strokeDasharray="4 3" />
    </svg>
  )
}

/** Blue ring around a post-log point: numbers revised with new post-logs. */
function RevisedSwatch() {
  return (
    <svg width={20} height={14} viewBox="0 0 20 14" aria-hidden="true">
      <circle cx={10} cy={7} r={5.75} fill="none" stroke="var(--preliminary)" strokeWidth={1.5} />
      <circle cx={10} cy={7} r={2.5} fill="var(--ink)" />
    </svg>
  )
}

function ErrorPanel({ onRetry }: { onRetry?: () => void }) {
  return (
    <div className="error-panel" role="alert">
      <img src={alertIcon} width={24} height={24} alt="" />
      <p className="t-body-strong ink">Couldn’t load delivery data</p>
      <p className="t-body muted">Post-log and ACR data are unavailable right now. Try again in a few minutes.</p>
      <button type="button" className="retry-btn t-body-strong" onClick={onRetry}>
        Try again
      </button>
    </div>
  )
}

function S({ w, h = 11 }: { w: number; h?: number }) {
  return <span className="skeleton" style={{ width: w, height: h }} />
}

function LoadingWidget() {
  return (
    <article className="widget" aria-label="Campaign delivery" aria-busy="true">
      <span className="sr-only" role="status">
        Loading delivery data…
      </span>
      <div className="kpis kpis-skeleton" aria-hidden="true">
        <div className="kpi">
          <S w={254} />
          <div className="sk-value">
            <S w={108} h={36} />
            <S w={38} h={12} />
          </div>
          <S w={237} />
        </div>
        <div className="kpi">
          <S w={54} />
          <div className="sk-value">
            <S w={65} h={36} />
            <S w={38} h={12} />
          </div>
          <div className="sk-row">
            <S w={55} />
            <S w={105} />
          </div>
        </div>
      </div>
      <div className="chart-block" aria-hidden="true">
        <span className="skeleton skeleton-chart" />
        <div className="legend legend-skeleton">
          <S w={80} />
          <S w={76} />
          <S w={36} />
          <S w={38} />
        </div>
      </div>
      <div className="widget-footer footer-skeleton" aria-hidden="true">
        <S w={191} />
        <S w={135} />
      </div>
    </article>
  )
}
