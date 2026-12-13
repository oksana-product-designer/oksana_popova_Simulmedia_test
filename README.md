# TV+ Campaign delivery widget: prototype

An interactive prototype of the campaign delivery widget for one linear TV campaign.
It combines two data sources:

- **Network post-logs**: the official record. They arrive 3–5 days late.
- **ACR**: smart-TV sample data. Near real-time, but preliminary.

When post-logs arrive for a day, they **replace** ACR for that day. The two are never summed.

The page opens on the default **4. Mid-flight** state. A sidebar switches between all 16 states
from the Figma file (campaign lifecycle, pace status, data quality, system states).

## Run locally

Requires Node.js 20.19+ (or 22+).

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually http://localhost:5173).

| Command           | What it does                         |
| ----------------- | ------------------------------------ |
| `npm run dev`     | Dev server with hot reload           |
| `npm run build`   | Type-check and build to `dist/`      |
| `npm run preview` | Serve the production build locally   |
| `npm run lint`    | Lint with oxlint                     |

## Using the prototype

- **Switch states**: click a state in the sidebar, or press ↑/↓ (or ←/→) anywhere on the page.
- **On a phone or tablet** (narrower than 1040 px) the sidebar becomes a top bar: ‹ / › step through
  the states and tapping the state name opens the full list. The widget keeps its 700 px design and
  scrolls sideways on screens narrower than that.
- **Link to a state**: the active state is kept in the URL, e.g. `?state=paused`.
  IDs: `scheduled`, `launched`, `early-flight`, `mid-flight`, `postlogs-delayed`, `paused`, `ended`,
  `final`, `on-track`, `ahead`, `at-risk`, `sources-disagree`, `numbers-revised`, `partial-postlogs`,
  `loading`, `error`.
- **Read a day**: hover the chart. The crosshair snaps to the nearest day. Past days show the
  delivered total, its source and the plan; future days show the forecast, likely range and goal.
- **Keyboard**: Tab to the chart, then ←/→ move day by day, Home/End jump to Dec 1/Dec 21, Esc hides the tooltip.
- **Error → Try again** shows Loading for about 1.2 s, then returns to Mid-flight.
- Motion (cross-fade of numbers and chart lines, ~220 ms) is off when the OS asks for reduced motion.

## Deploy

Live: https://oksana-product-designer.github.io/oksana_popova_Simulmedia_test/

The site is deployed to GitHub Pages by `.github/workflows/deploy.yml` on every push to `main`:
it runs `npm run build` and publishes `dist/`. In the repository settings, **Pages → Source** must
be set to **GitHub Actions**. The Vite `base` in `vite.config.ts` matches the repository name.

## How it is built

- Vite + React + TypeScript, plain CSS with CSS variables. No UI kit, no chart library.
- `src/states.ts`: all 16 states in one typed config.
- `src/components/DeliveryWidget.tsx`: one component renders any state (`<DeliveryWidget state={…} />`).
- `src/components/DeliveryChart.tsx`: the chart, hand-written SVG on the Figma geometry
  (636×300, plot x=46…636, y=30…272, 11 px per 1M).
- `src/lib/series.ts`: builds the cumulative series from the daily delivery shape, scaled so the
  last data day equals the state's total; paused days contribute 0. The forecast runs linearly from
  the last data point to Dec 21, and its range widens linearly to the state's low/high.
- `src/styles/tokens.css`: colour and type tokens from the Figma file.
- Icons and legend swatches in `src/assets/icons/` are exported from Figma.

Design source: Figma file "Oksana_Popova_Simulmedia_test" (default widget node `4:16`,
hover node `8:2`, state sections `19:929`, `19:1296`, `19:1667`, `19:1900`).
