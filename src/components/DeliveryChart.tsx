import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, MouseEvent } from 'react'
import { GOAL, type WidgetState } from '../states'
import {
  BASELINE,
  DAYS,
  DAY_W,
  H,
  LINE_TOP,
  PLOT_LEFT,
  PLOT_TOP,
  W,
  areaPath,
  bandPath,
  buildSeries,
  chartSummary,
  dayInfo,
  dayLabel,
  fmtM,
  fmtSigned,
  linePath,
  planned,
  x,
  y,
  type DayInfo,
  type Series,
} from '../lib/series'
import { usePresence } from '../lib/usePresence'
import swatchPostlogs from '../assets/icons/swatch-postlogs.svg'
import swatchAcr from '../assets/icons/swatch-acr.svg'

const Y_TICKS = [0, 5, 10, 15, 20]
/** Date labels, positioned as in Figma (left edge, px). */
const X_TICKS = [
  { label: 'Dec 1', left: 46 },
  { label: 'Dec 7', left: 207 },
  { label: 'Dec 14', left: 411 },
  { label: 'Dec 21', left: 592 },
]

const inFlight = (day: number) => day >= 1 && day <= DAYS

/* ────────────────────────────────────────────────────────────────── */

export function DeliveryChart({ state }: { state: WidgetState }) {
  const series = useMemo(() => buildSeries(state), [state])
  const layers = usePresence(state.id, { state, series })
  const [hover, setHover] = useState<number | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const liveId = useId()

  const info = hover != null ? dayInfo(state, series, hover) : null

  const dayFromEvent = (e: MouseEvent) => {
    const rect = ref.current!.getBoundingClientRect()
    const mx = e.clientX - rect.left
    const d = Math.round((mx - PLOT_LEFT) / DAY_W) + 1
    return Math.min(DAYS, Math.max(1, d))
  }

  const onKeyDown = (e: KeyboardEvent) => {
    const start = inFlight(state.today) ? state.today : state.last || 1
    let step: ((h: number | null) => number | null) | null = null
    if (e.key === 'ArrowRight') step = (h) => (h == null ? start : Math.min(DAYS, h + 1))
    else if (e.key === 'ArrowLeft') step = (h) => (h == null ? start : Math.max(1, h - 1))
    else if (e.key === 'Home') step = () => 1
    else if (e.key === 'End') step = () => DAYS
    else if (e.key === 'Escape') step = () => null
    if (!step) return
    e.preventDefault()
    e.stopPropagation()
    setHover(step)
  }

  return (
    <div
      ref={ref}
      className="chart"
      tabIndex={0}
      role="group"
      aria-roledescription="chart"
      aria-label={chartSummary(state, series)}
      aria-describedby={liveId}
      onMouseMove={(e) => setHover(dayFromEvent(e))}
      onMouseLeave={() => setHover(null)}
      onKeyDown={onKeyDown}
      onBlur={() => setHover(null)}
    >
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" overflow="visible">
        <defs>
          <linearGradient id="postlog-fill" x1="0" x2="0" y1={PLOT_TOP} y2={BASELINE} gradientUnits="userSpaceOnUse">
            <stop stopColor="var(--ink)" stopOpacity={0.22} />
            <stop offset="1" stopColor="var(--ink)" stopOpacity={0} />
          </linearGradient>
        </defs>

        {/* 1–2. Future zone and paused band (per state, cross-faded) */}
        {layers.map((l) => (
          <g key={l.key} className={l.leaving ? 'layer leave' : 'layer enter'}>
            <BackLayers state={l.value.state} />
          </g>
        ))}

        {/* 3. Grid */}
        {Y_TICKS.slice(1).map((v) => (
          <line key={v} x1={PLOT_LEFT} x2={W} y1={y(v)} y2={y(v)} stroke="var(--border-subtle)" />
        ))}

        {/* 4–6. Areas and bands */}
        {layers.map((l) => (
          <g key={l.key} className={l.leaving ? 'layer leave' : 'layer enter'}>
            <AreaLayers series={l.value.series} />
          </g>
        ))}

        {/* 7. Baseline */}
        <line x1={PLOT_LEFT} x2={W} y1={BASELINE} y2={BASELINE} stroke="var(--border)" />

        {/* 8. Goal */}
        <line
          x1={PLOT_LEFT}
          x2={W}
          y1={y(GOAL)}
          y2={y(GOAL)}
          stroke="var(--goal)"
          strokeWidth={1.5}
          strokeDasharray="6 4"
          strokeDashoffset={3}
        />

        {/* 9. Planned */}
        <path
          d={linePath(Array.from({ length: DAYS }, (_, i) => ({ day: i + 1, v: planned(i + 1) })))}
          fill="none"
          stroke="var(--planned)"
          strokeWidth={1.5}
          strokeLinejoin="round"
        />

        {/* 10–15. Lines and points */}
        {layers.map((l) => (
          <g key={l.key} className={l.leaving ? 'layer leave' : 'layer enter'}>
            <LineLayers state={l.value.state} series={l.value.series} />
          </g>
        ))}

        {info && <HoverMarks info={info} />}
      </svg>

      {/* Axis labels */}
      {Y_TICKS.map((v) => (
        <span key={v} className="axis axis-y t-num-s" style={{ top: y(v) - 8 }}>
          {v === 0 ? '0' : `${v}M`}
        </span>
      ))}
      {X_TICKS.map((t) => (
        <span key={t.label} className="axis axis-x t-num-s" style={{ left: t.left }}>
          {t.label}
        </span>
      ))}

      {/* Today label (per state, cross-faded) */}
      {layers.map((l) => (
        <div key={l.key} className={l.leaving ? 'layer leave' : 'layer enter'}>
          <Labels state={l.value.state} />
        </div>
      ))}

      {info && <Tooltip info={info} />}

      <div id={liveId} className="sr-only" aria-live="polite">
        {info ? describeDay(info) : 'Use the left and right arrow keys to read each day.'}
      </div>
    </div>
  )
}

/* ── Layers ─────────────────────────────────────────────────────── */

function BackLayers({ state: s }: { state: WidgetState }) {
  return (
    <>
      {inFlight(s.today) && (
        <rect x={x(s.today)} y={PLOT_TOP} width={W - x(s.today)} height={BASELINE - PLOT_TOP} fill="var(--surface-muted)" />
      )}
      {s.paused && (
        <rect
          x={x(s.paused[0] - 0.5)}
          y={PLOT_TOP}
          width={(s.paused[1] - s.paused[0] + 1) * DAY_W}
          height={BASELINE - PLOT_TOP}
          fill="var(--planned)"
          fillOpacity={0.16}
        />
      )}
    </>
  )
}

function AreaLayers({ series }: { series: Series }) {
  return (
    <>
      {series.postlogs.length > 1 && <path d={areaPath(series.postlogs)} fill="url(#postlog-fill)" />}
      {series.acr.length > 1 && (
        <>
          <path d={areaPath(series.acr)} fill="var(--preliminary)" fillOpacity={0.08} />
          <path d={bandPath(series.acrHi, series.acrLo)} fill="var(--preliminary)" fillOpacity={0.16} />
        </>
      )}
      {series.forecast.length > 1 && (
        <>
          <path d={bandPath(series.fcHi, series.fcLo)} fill="var(--ink)" fillOpacity={0.12} />
          {[series.fcHi, series.fcLo].map((edge, i) => (
            <path
              key={i}
              d={linePath(edge)}
              fill="none"
              stroke="var(--ink)"
              strokeOpacity={0.5}
              strokeDasharray="3 3"
              strokeDashoffset={1.5}
            />
          ))}
        </>
      )}
    </>
  )
}

function LineLayers({ state: s, series }: { state: WidgetState; series: Series }) {
  const hasCut = s.cut > 0 && s.cut < s.last
  const lastPt = s.last > 0 ? { day: s.last, v: series.cum[s.last] } : null
  const lastIsAcr = s.last > s.cut
  return (
    <>
      {/* 10. Post-log cutoff */}
      {hasCut && (
        <line
          x1={x(s.cut)}
          x2={x(s.cut)}
          y1={LINE_TOP}
          y2={BASELINE}
          stroke="var(--border)"
          strokeDasharray="2 3"
          strokeDashoffset={1}
        />
      )}
      {/* 11. Today */}
      {inFlight(s.today) && (
        <line x1={x(s.today)} x2={x(s.today)} y1={LINE_TOP} y2={BASELINE} stroke="var(--ink)" strokeOpacity={0.45} />
      )}
      {/* 12. Post-logs */}
      {series.postlogs.length > 1 && (
        <path
          d={linePath(series.postlogs)}
          fill="none"
          stroke="var(--ink)"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {/* ACR reading over confirmed days (Sources disagree) */}
      {series.acrCompare.length > 1 && (
        <path
          d={linePath(series.acrCompare)}
          fill="none"
          stroke="var(--preliminary)"
          strokeWidth={1.5}
          strokeDasharray="4 3"
        />
      )}
      {/* 13. ACR */}
      {series.acr.length > 1 && (
        <path
          d={linePath(series.acr)}
          fill="none"
          stroke="var(--preliminary)"
          strokeWidth={3}
          strokeLinejoin="round"
          strokeDasharray="7 4"
          strokeDashoffset={3.5}
        />
      )}
      {/* 14. Forecast */}
      {series.forecast.length > 1 && (
        <path
          d={linePath(series.forecast)}
          fill="none"
          stroke="var(--ink)"
          strokeWidth={2}
          strokeLinecap="round"
          strokeDasharray="0.5 5"
        />
      )}
      {/* 15. Points */}
      {inFlight(s.today) && s.last > 0 && (
        <circle cx={x(s.today)} cy={y(planned(s.today))} r={3.5} fill="var(--surface)" stroke="var(--planned)" strokeWidth={1.5} />
      )}
      {hasCut && (
        <circle cx={x(s.cut)} cy={y(series.cum[s.cut])} r={4} fill="var(--ink)" stroke="var(--surface)" strokeWidth={2} />
      )}
      {s.revised && hasCut && (
        <circle cx={x(s.cut)} cy={y(series.cum[s.cut])} r={9} fill="none" stroke="var(--preliminary)" strokeWidth={1.5} />
      )}
      {lastPt && (
        <circle
          cx={x(lastPt.day)}
          cy={y(lastPt.v)}
          r={5.5}
          fill={lastIsAcr ? 'var(--preliminary)' : 'var(--ink)'}
          stroke="var(--surface)"
          strokeWidth={2.5}
        />
      )}
    </>
  )
}

function Labels({ state: s }: { state: WidgetState }) {
  return (
    <>
      {inFlight(s.today) && (
        <span className="today-label t-body-strong" style={{ left: x(s.today) + 8.5 }}>
          Today
        </span>
      )}
    </>
  )
}

/* ── Hover ─────────────────────────────────────────────────────── */

function pointFor(info: DayInfo) {
  if (info.kind === 'plan') return { v: info.planned, color: 'plan' as const }
  if (info.kind === 'forecast') return { v: info.v, color: 'var(--ink)' }
  return { v: info.v, color: info.source === 'acr' ? 'var(--preliminary)' : 'var(--ink)' }
}

function HoverMarks({ info }: { info: DayInfo }) {
  const cx = x(info.day)
  const p = pointFor(info)
  return (
    <g className="hover-marks">
      <line
        x1={cx}
        x2={cx}
        y1={PLOT_TOP}
        y2={BASELINE}
        stroke="var(--muted)"
        strokeDasharray="3 3"
        strokeDashoffset={1.5}
      />
      {p.color === 'plan' ? (
        <circle cx={cx} cy={y(p.v)} r={3.5} fill="var(--surface)" stroke="var(--planned)" strokeWidth={1.5} />
      ) : (
        <circle cx={cx} cy={y(p.v)} r={4} fill={p.color} stroke="var(--surface)" strokeWidth={2} />
      )}
    </g>
  )
}

const GAP = 14

function Tooltip({ info }: { info: DayInfo }) {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 178, h: 110 })

  useLayoutEffect(() => {
    if (!ref.current) return
    const { offsetWidth: w, offsetHeight: h } = ref.current
    setSize((s) => (s.w === w && s.h === h ? s : { w, h }))
  }, [info])

  const cx = x(info.day)
  // Horizontal: right of the crosshair if it fits, else left.
  const left = cx + GAP + size.w <= W ? cx + GAP : cx - GAP - size.w
  // Vertical: below the hovered point (and below the forecast range), else above; stay inside the chart.
  const p = pointFor(info)
  const lowEdge = info.kind === 'forecast' ? Math.max(y(p.v), y(info.lo)) : y(p.v)
  let top = lowEdge + 20
  if (top + size.h > H) top = y(info.kind === 'forecast' ? info.hi : p.v) - 20 - size.h
  top = Math.max(0, Math.min(H - size.h, top))

  return (
    <div ref={ref} className="tooltip" style={{ left, top }} aria-hidden="true">
      {info.kind === 'forecast' && (
        <>
          <p className="t-body-strong tt-muted">
            {dayLabel(info.day)} · Forecast{info.paused ? ', paused' : ''}
          </p>
          <div className="tt-value">
            <span className="t-num-m">{fmtM(info.v)}</span>
            <span className="t-body tt-muted">{Math.round((info.v / GOAL) * 100)}% of goal</span>
          </div>
          <dl className="tt-rows t-body">
            <div>
              <dt>Likely range</dt>
              <dd className="t-num-s">
                {info.lo.toFixed(1)}–{fmtM(info.hi)}
              </dd>
            </div>
            <div>
              <dt>Goal</dt>
              <dd className="t-num-s">{GOAL}M</dd>
            </div>
          </dl>
        </>
      )}
      {info.kind === 'past' && (
        <>
          <p className="t-body-strong tt-muted">
            {dayLabel(info.day)}
            {info.paused ? ' · Paused' : ''}
          </p>
          <div className="tt-value">
            <span className="t-num-m">{fmtM(info.v)}</span>
            <span className="t-body tt-muted">delivered</span>
          </div>
          <dl className="tt-rows t-body">
            <div>
              <dt>Source</dt>
              <dd className="tt-source">
                <img src={info.source === 'acr' ? swatchAcr : swatchPostlogs} width={20} height={8} alt="" />
                {info.source === 'acr' ? 'ACR (preliminary)' : 'Network post-logs'}
              </dd>
            </div>
            {info.acrReading != null && (
              <div>
                <dt>ACR reading</dt>
                <dd className="t-num-s">
                  {fmtM(info.acrReading)} (+{Math.round((info.acrReading / info.v - 1) * 100)}%)
                </dd>
              </div>
            )}
            {info.revised != null && (
              <div>
                <dt>Updated today</dt>
                <dd className="t-num-s">{fmtSigned(info.revised)} vs ACR</dd>
              </div>
            )}
            <div>
              <dt>Planned</dt>
              <dd className="t-num-s">{fmtM(info.planned)}</dd>
            </div>
          </dl>
        </>
      )}
      {info.kind === 'plan' && (
        <>
          <p className="t-body-strong tt-muted">
            {dayLabel(info.day)}
            {info.paused ? ' · Paused' : ''}
          </p>
          <dl className="tt-rows t-body">
            <div>
              <dt>Planned</dt>
              <dd className="t-num-s">{fmtM(info.planned)}</dd>
            </div>
            <div>
              <dt>Goal</dt>
              <dd className="t-num-s">{GOAL}M</dd>
            </div>
          </dl>
        </>
      )}
    </div>
  )
}

function describeDay(info: DayInfo): string {
  const p = info.paused ? ' Delivery paused this day.' : ''
  if (info.kind === 'past')
    return `${dayLabel(info.day)}:${p} ${fmtM(info.v)} delivered, source ${
      info.source === 'acr' ? 'ACR (preliminary)' : 'Network post-logs'
    }.${info.acrReading != null ? ` ACR reading ${fmtM(info.acrReading)}.` : ''}${
      info.revised != null ? ` Updated today, ${fmtSigned(info.revised)} vs ACR.` : ''
    } Planned ${fmtM(info.planned)}.`
  if (info.kind === 'forecast')
    return `Forecast ${dayLabel(info.day)}:${p} ${fmtM(info.v)}, ${Math.round(
      (info.v / GOAL) * 100,
    )}% of goal. Likely range ${info.lo.toFixed(1)} to ${fmtM(info.hi)}. Goal ${GOAL}M.`
  return `${dayLabel(info.day)}:${p} planned ${fmtM(info.planned)}. No delivery data yet.`
}
