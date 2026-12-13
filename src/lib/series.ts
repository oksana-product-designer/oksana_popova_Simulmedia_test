import { GOAL, type WidgetState } from '../states'

/* ── Chart geometry (matches the Figma "Chart graphics" frame, 636×300) ── */
export const W = 636
export const H = 300
export const PLOT_LEFT = 46
export const PLOT_TOP = 30
export const BASELINE = 272
export const DAYS = 21
export const Y_MAX = 22
export const DAY_W = (W - PLOT_LEFT) / (DAYS - 1) // 29.5
export const PX_PER_M = (BASELINE - PLOT_TOP) / Y_MAX // 11
/** vertical lines (Today, cutoff, crosshair) start above the plot */
export const LINE_TOP = 20

export const x = (day: number) => PLOT_LEFT + (day - 1) * DAY_W
export const y = (v: number) => BASELINE - v * PX_PER_M

/** Daily delivery shape; scaled so the total on the last data day equals the state's total. */
const SHAPE = [
  0.62, 0.8, 0.92, 0.98, 1.02, 1.06, 1.08, 1.1, 1.06, 1.04, 1.04, 1.02, 1.0, 0.96, 0.95, 0.97, 0.98,
  0.96, 0.94, 0.92, 0.9,
]

/** Planned cumulative: linear to 15.4M on Dec 14, then to 20M on Dec 21. */
export function planned(day: number): number {
  if (day <= 14) return (15.4 / 14) * day
  return 15.4 + ((GOAL - 15.4) / 7) * (day - 14)
}

export interface Pt {
  day: number
  v: number
}

export interface Series {
  /** cumulative delivered, index = day (1..last); index 0 = 0 */
  cum: number[]
  postlogs: Pt[]
  acr: Pt[]
  /** upper/lower edge of the ACR uncertainty band (±10% of the ACR increment) */
  acrHi: Pt[]
  acrLo: Pt[]
  forecast: Pt[]
  fcHi: Pt[]
  fcLo: Pt[]
  /** ACR reading over confirmed days (Sources disagree) */
  acrCompare: Pt[]
}

export function isPausedDay(s: WidgetState, day: number) {
  return !!s.paused && day >= s.paused[0] && day <= s.paused[1]
}

export function buildSeries(s: WidgetState): Series {
  const cum: number[] = [0]
  if (s.last > 0) {
    const daily = SHAPE.slice(0, s.last).map((v, i) => (isPausedDay(s, i + 1) ? 0 : v))
    const sum = daily.reduce((a, b) => a + b, 0)
    const k = s.total / sum
    let run = 0
    daily.forEach((v) => {
      run += v * k
      cum.push(run)
    })
  }

  const range = (from: number, to: number) =>
    Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i)

  const postlogs = s.cut > 0 ? range(1, s.cut).map((day) => ({ day, v: cum[day] })) : []
  const acrStart = s.cut > 0 ? s.cut : 1
  const acr = s.last > s.cut ? range(acrStart, s.last).map((day) => ({ day, v: cum[day] })) : []
  const base = s.cut > 0 ? cum[s.cut] : 0
  const acrHi = acr.map((p) => ({ day: p.day, v: p.v + 0.1 * (p.v - base) }))
  const acrLo = acr.map((p) => ({ day: p.day, v: p.v - 0.1 * (p.v - base) }))

  let forecast: Pt[] = []
  let fcHi: Pt[] = []
  let fcLo: Pt[] = []
  if (s.fc && s.last > 0 && s.last < DAYS) {
    const v0 = cum[s.last]
    const n = DAYS - s.last
    const days = range(s.last, DAYS)
    const t = (d: number) => (d - s.last) / n
    forecast = days.map((day) => ({ day, v: v0 + (s.fc!.end - v0) * t(day) }))
    fcHi = days.map((day) => ({ day, v: v0 + (s.fc!.hi - v0) * t(day) }))
    fcLo = days.map((day) => ({ day, v: v0 + (s.fc!.lo - v0) * t(day) }))
  }

  const acrCompare = s.acrOver ? postlogs.map((p) => ({ day: p.day, v: p.v * s.acrOver! })) : []

  return { cum, postlogs, acr, acrHi, acrLo, forecast, fcHi, fcLo, acrCompare }
}

/* ── SVG path helpers ── */
const r = (n: number) => Math.round(n * 100) / 100

export function linePath(pts: Pt[]): string {
  return pts.map((p, i) => `${i ? 'L' : 'M'}${r(x(p.day))} ${r(y(p.v))}`).join('')
}

/** Closed area from a line down to the baseline. */
export function areaPath(pts: Pt[]): string {
  if (!pts.length) return ''
  const first = pts[0]
  const last = pts[pts.length - 1]
  return `M${r(x(first.day))} ${BASELINE}${pts
    .map((p) => `L${r(x(p.day))} ${r(y(p.v))}`)
    .join('')}L${r(x(last.day))} ${BASELINE}Z`
}

/** Closed band between an upper and a lower line. */
export function bandPath(hi: Pt[], lo: Pt[]): string {
  if (!hi.length) return ''
  return `${linePath(hi)}${[...lo]
    .reverse()
    .map((p) => `L${r(x(p.day))} ${r(y(p.v))}`)
    .join('')}Z`
}

/* ── Formatting ── */
export const fmtM = (v: number) => `${v.toFixed(1)}M`
export const fmtSigned = (v: number) => `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(1)}M`
export const dayLabel = (day: number) => `Dec ${day}`

/* ── Hover info for one day ── */
export type DayInfo = (
  | {
      kind: 'past'
      day: number
      v: number
      source: 'postlogs' | 'acr'
      planned: number
      /** ACR reading for a confirmed day (Sources disagree) */
      acrReading?: number
      /** change from replacing ACR with post-logs (Numbers revised, cutoff day) */
      revised?: number
    }
  | { kind: 'forecast'; day: number; v: number; lo: number; hi: number }
  | { kind: 'plan'; day: number; planned: number }
) & { paused?: boolean }

export function dayInfo(s: WidgetState, series: Series, day: number): DayInfo {
  const paused = isPausedDay(s, day) || undefined
  if (day <= s.last) {
    return {
      kind: 'past',
      day,
      v: series.cum[day],
      source: day <= s.cut ? 'postlogs' : 'acr',
      planned: planned(day),
      acrReading: s.acrOver && day <= s.cut ? series.cum[day] * s.acrOver : undefined,
      revised: s.revised && day === s.cut ? s.revised : undefined,
      paused,
    }
  }
  const f = series.forecast.find((p) => p.day === day)
  if (f) {
    return {
      kind: 'forecast',
      day,
      v: f.v,
      lo: series.fcLo.find((p) => p.day === day)!.v,
      hi: series.fcHi.find((p) => p.day === day)!.v,
      paused,
    }
  }
  return { kind: 'plan', day, planned: planned(day), paused }
}

/** Short text summary of the chart, used as its aria-label. */
export function chartSummary(s: WidgetState, series: Series): string {
  const parts = ['Cumulative impressions, Dec 1 to Dec 21. Goal 20M.']
  if (s.last === 0) {
    parts.push('No delivery data yet.')
    if (s.today >= 1) parts.push(`Today is ${dayLabel(s.today)}.`)
  } else {
    if (s.cut > 0)
      parts.push(`Network post-logs confirm ${fmtM(series.cum[s.cut])} through ${dayLabel(s.cut)}.`)
    if (s.last > s.cut)
      parts.push(
        `ACR (preliminary) brings the total to ${fmtM(series.cum[s.last])} by ${dayLabel(s.last)}.`,
      )
    if (s.paused) parts.push(`Delivery paused ${dayLabel(s.paused[0])} to ${s.paused[1]}.`)
    if (s.acrOver)
      parts.push(`For confirmed days ACR reads ${Math.round((s.acrOver - 1) * 100)}% above post-logs.`)
    if (s.revised)
      parts.push(
        `Post-logs for ${dayLabel(s.cut)} arrived today and changed the total by ${fmtSigned(s.revised)}.`,
      )
  }
  if (s.today >= 1 && s.today <= DAYS)
    parts.push(`Planned by today: ${fmtM(planned(s.today))}.`)
  if (s.fc)
    parts.push(
      `Forecast ${fmtM(s.fc.end)} by Dec 21, likely range ${s.fc.lo.toFixed(1)} to ${fmtM(s.fc.hi)}.`,
    )
  return parts.join(' ')
}
