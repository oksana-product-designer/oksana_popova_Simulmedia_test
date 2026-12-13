/**
 * All 16 widget states in one typed config.
 * One <DeliveryWidget state={...}/> renders any of them.
 *
 * Day numbers are campaign days: 1 = Dec 1 … 21 = Dec 21.
 *  - today: the current day (0 = before the flight, 22 = after it ended)
 *  - cut:   last day covered by network post-logs (0 = none)
 *  - last:  last day with any data (post-logs or ACR)
 *  - total: cumulative impressions (M) on the last data day
 * Any text set to null is hidden.
 */

export type Group = 'Campaign lifecycle' | 'Pace status' | 'Data quality' | 'System states'

export type Tone = 'neg' | 'ink' | 'muted'

export interface Forecast {
  /** forecast total on Dec 21 */
  end: number
  /** likely range on Dec 21 */
  lo: number
  hi: number
}

export interface StateTexts {
  /** delivered value, e.g. "14.0M" */
  dv: string | null
  /** plan value, e.g. "/ 20M" */
  pv: string | null
  /** preliminary note under the delivered value */
  pre: string | null
  /** hide the dashed ACR dot in front of the note */
  preNoDot?: boolean
  /** pace value, e.g. "−9%" */
  pace: string | null
  /** gap value, e.g. "−1.4M" */
  gap: string | null
  /** status label, e.g. "Behind pace" */
  st: string | null
  /** status detail, e.g. "vs 15.4M planned today" */
  sd: string | null
  /** footer, first freshness line */
  f1: string | null
  /** footer, second freshness line */
  f2: string | null
}

export interface WidgetState {
  id: string
  group: Group
  name: string
  description: string
  today: number
  cut: number
  last: number
  total: number
  /** inclusive day range with no delivery */
  paused?: [number, number]
  fc?: Forecast
  tone: Tone
  /** ACR reading over confirmed days, as a multiple of post-logs */
  acrOver?: number
  /** post-logs just replaced ACR: change in the total (M); the cutoff point gets a ring */
  revised?: number
  /** extra legend entry explaining a state-specific mark (paused band, comparison line, revision ring) */
  legendNote?: string
  /** non-data system states */
  system?: 'loading' | 'error'
  texts: StateTexts
}

export const GOAL = 20

const FOOT_MID = {
  f1: 'Network post-logs received through Dec 10',
  f2: 'ACR data updated today 06:00',
}

const MID_TEXTS: StateTexts = {
  dv: '14.0M',
  pv: '/ 20M',
  pre: 'incl. 4.1M ACR, awaiting post-logs',
  pace: '−9%',
  gap: '−1.4M',
  st: 'Behind pace',
  sd: 'vs 15.4M planned today',
  ...FOOT_MID,
}

const MID = { today: 14, cut: 10, last: 14 }

export const STATES: WidgetState[] = [
  // ── Campaign lifecycle ────────────────────────────────────────────
  {
    id: 'scheduled',
    group: 'Campaign lifecycle',
    name: 'Scheduled',
    description:
      'Before the flight starts. Only the plan is shown; there is no data and no pace status yet.',
    today: 0,
    cut: 0,
    last: 0,
    total: 0,
    tone: 'muted',
    texts: {
      dv: '0',
      pv: '/ 20M',
      pre: null,
      pace: '—',
      gap: null,
      st: 'Not started',
      sd: 'flight starts Dec 1',
      f1: 'No airings yet',
      f2: 'First ACR data expected Dec 2, 06:00',
    },
  },
  {
    id: 'launched',
    group: 'Campaign lifecycle',
    name: 'Launched, waiting for data',
    description: 'Day 1. Spots are airing, but the first ACR data has not arrived yet.',
    today: 1,
    cut: 0,
    last: 0,
    total: 0,
    tone: 'muted',
    texts: {
      dv: '0',
      pv: '/ 20M',
      pre: null,
      pace: '—',
      gap: null,
      st: 'Waiting for first data',
      sd: 'ACR expected Dec 2, 06:00',
      f1: 'No post-logs yet',
      f2: 'ACR data expected Dec 2, 06:00',
    },
  },
  {
    id: 'early-flight',
    group: 'Campaign lifecycle',
    name: 'Early flight, ACR only',
    description:
      'Day 4. Every impression is preliminary ACR; no post-logs yet, so the forecast range is wide.',
    today: 4,
    cut: 0,
    last: 4,
    total: 4.3,
    fc: { end: 19.6, lo: 17.2, hi: 21.6 },
    tone: 'ink',
    texts: {
      dv: '4.3M',
      pv: '/ 20M',
      pre: 'all 4.3M from ACR, awaiting post-logs',
      pace: '−2%',
      gap: '−0.1M',
      st: 'On track',
      sd: 'vs 4.4M planned today',
      f1: 'No post-logs received yet',
      f2: 'ACR data updated today 06:00',
    },
  },
  {
    id: 'mid-flight',
    group: 'Campaign lifecycle',
    name: 'Mid-flight',
    description:
      'Default state. Post-logs confirm Dec 1–10, ACR covers the days after. Behind plan by 9%.',
    ...MID,
    total: 14.0,
    fc: { end: 18.2, lo: 17.4, hi: 19.0 },
    tone: 'neg',
    texts: MID_TEXTS,
  },
  {
    id: 'postlogs-delayed',
    group: 'Campaign lifecycle',
    name: 'Post-logs delayed',
    description:
      'Post-logs stopped at Dec 6, later than the usual 3–5 days. A larger share of the total is preliminary.',
    today: 14,
    cut: 6,
    last: 14,
    total: 14.0,
    fc: { end: 18.2, lo: 17.0, hi: 19.4 },
    tone: 'neg',
    texts: {
      ...MID_TEXTS,
      pre: 'incl. 8.3M ACR, post-logs delayed',
      f1: 'Post-logs delayed: last received Dec 6 (usually 3–5 days)',
    },
  },
  {
    id: 'paused',
    group: 'Campaign lifecycle',
    name: 'Paused',
    description:
      'The flight is paused from Dec 9. No new delivery; pace is shown but not flagged until the flight resumes.',
    today: 10,
    cut: 7,
    last: 10,
    total: 7.4,
    paused: [9, 12],
    fc: { end: 17.6, lo: 16.6, hi: 18.6 },
    tone: 'muted',
    legendNote: 'Paused Dec 9–12',
    texts: {
      dv: '7.4M',
      pv: '/ 20M',
      pre: 'incl. 1.0M ACR, awaiting post-logs',
      pace: '−33%',
      gap: '−3.6M',
      st: 'Paused',
      sd: 'resumes Dec 13',
      f1: 'Network post-logs received through Dec 7',
      f2: 'ACR data updated today 06:00',
    },
  },
  {
    id: 'ended',
    group: 'Campaign lifecycle',
    name: 'Ended, awaiting final post-logs',
    description:
      'The flight ended Dec 21. Post-logs are still arriving for the last days, so the total can still change.',
    today: 22,
    cut: 18,
    last: 21,
    total: 18.4,
    tone: 'neg',
    texts: {
      dv: '18.4M',
      pv: '/ 20M',
      pre: 'incl. 2.6M ACR, final by Dec 26',
      pace: '−8%',
      gap: '−1.6M',
      st: 'Below goal',
      sd: 'final numbers by Dec 26',
      f1: 'Network post-logs received through Dec 18',
      f2: 'ACR data updated Dec 22, 06:00',
    },
  },
  {
    id: 'final',
    group: 'Campaign lifecycle',
    name: 'Final',
    description:
      'All post-logs received. The number is final and becomes the basis for any makegood discussion.',
    today: 22,
    cut: 21,
    last: 21,
    total: 18.6,
    tone: 'neg',
    texts: {
      dv: '18.6M',
      pv: '/ 20M',
      pre: 'Final, all post-logs received',
      preNoDot: true,
      pace: '−7%',
      gap: '−1.4M',
      st: 'Under-delivered',
      sd: '1.4M short of the 20M goal',
      f1: 'Network post-logs complete through Dec 21',
      f2: 'Final report Dec 26',
    },
  },

  // ── Pace status ───────────────────────────────────────────────────
  {
    id: 'on-track',
    group: 'Pace status',
    name: 'On track',
    description:
      'Within ±3% of planned delivery for today. Pace is shown in neutral colour, no warning.',
    ...MID,
    total: 15.2,
    fc: { end: 19.8, lo: 19.0, hi: 20.6 },
    tone: 'ink',
    texts: {
      ...MID_TEXTS,
      dv: '15.2M',
      pre: 'incl. 4.5M ACR, awaiting post-logs',
      pace: '−1%',
      gap: '−0.2M',
      st: 'On track',
    },
  },
  {
    id: 'ahead',
    group: 'Pace status',
    name: 'Ahead of plan',
    description:
      'More than 3% above planned delivery. Shown neutrally: over-delivery is not a problem for the client.',
    ...MID,
    total: 16.4,
    fc: { end: 21.2, lo: 20.4, hi: 22.0 },
    tone: 'ink',
    texts: {
      ...MID_TEXTS,
      dv: '16.4M',
      pre: 'incl. 4.8M ACR, awaiting post-logs',
      pace: '+6%',
      gap: '+1.0M',
      st: 'Ahead of plan',
    },
  },
  {
    id: 'at-risk',
    group: 'Pace status',
    name: 'At risk',
    description:
      'More than 10% below plan. The forecast says the goal will be missed, so the account manager should step in.',
    ...MID,
    total: 12.0,
    fc: { end: 15.6, lo: 14.6, hi: 16.6 },
    tone: 'neg',
    texts: {
      ...MID_TEXTS,
      dv: '12.0M',
      pre: 'incl. 3.5M ACR, awaiting post-logs',
      pace: '−22%',
      gap: '−3.4M',
      st: 'At risk',
      sd: 'forecast 15.6M, 78% of goal',
    },
  },

  // ── Data quality ──────────────────────────────────────────────────
  {
    id: 'sources-disagree',
    group: 'Data quality',
    name: 'Sources disagree',
    description:
      'For confirmed days ACR reads 12% above post-logs, beyond the threshold. The ACR reading is drawn for comparison.',
    ...MID,
    total: 14.0,
    fc: { end: 18.2, lo: 17.4, hi: 19.0 },
    tone: 'neg',
    acrOver: 1.12,
    legendNote: 'ACR reading, +12%',
    texts: { ...MID_TEXTS, f1: 'ACR and post-logs differ by 12% for Dec 1–10' },
  },
  {
    id: 'numbers-revised',
    group: 'Data quality',
    name: 'Numbers revised',
    description:
      'New post-logs replaced ACR for Dec 8–10 and lowered the total. The change is marked so the drop is not a surprise.',
    ...MID,
    total: 14.0,
    fc: { end: 18.2, lo: 17.4, hi: 19.0 },
    tone: 'neg',
    revised: -0.3,
    legendNote: 'Updated with post-logs',
    texts: { ...MID_TEXTS, f1: 'Post-logs for Dec 8–10 arrived today: −0.3M vs ACR' },
  },
  {
    id: 'partial-postlogs',
    group: 'Data quality',
    name: 'Partial post-logs',
    description:
      'Two networks have not sent post-logs yet. Their days stay on ACR, so the preliminary share is higher.',
    ...MID,
    total: 14.0,
    fc: { end: 18.2, lo: 17.2, hi: 19.2 },
    tone: 'neg',
    texts: {
      ...MID_TEXTS,
      pre: 'incl. 4.9M ACR, 2 networks without post-logs',
      f1: 'Post-logs missing for 2 of 14 networks; ACR used instead',
    },
  },

  // ── System states ─────────────────────────────────────────────────
  {
    id: 'loading',
    group: 'System states',
    name: 'Loading',
    description:
      'Skeleton keeps the layout stable while post-log and ACR data load, so nothing jumps when numbers appear.',
    ...MID,
    total: 0,
    tone: 'muted',
    system: 'loading',
    texts: { dv: null, pv: null, pre: null, pace: null, gap: null, st: null, sd: null, f1: null, f2: null },
  },
  {
    id: 'error',
    group: 'System states',
    name: 'Error',
    description:
      'Data could not be loaded. No stale number is shown as current; the last successful update time is kept for context.',
    ...MID,
    total: 0,
    tone: 'muted',
    system: 'error',
    texts: {
      dv: '—',
      pv: null,
      pre: null,
      pace: '—',
      gap: null,
      st: null,
      sd: null,
      f1: 'Last successful update Dec 14, 06:00',
      f2: null,
    },
  },
]

export const DEFAULT_STATE_ID = 'mid-flight'

export const GROUPS: Group[] = ['Campaign lifecycle', 'Pace status', 'Data quality', 'System states']

export function findState(id: string | null | undefined): WidgetState | undefined {
  return STATES.find((s) => s.id === id)
}
