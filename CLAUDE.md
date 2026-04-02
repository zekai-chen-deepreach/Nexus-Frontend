@AGENTS.md

# Nexus Frontend — Claude Code Guide

## What This Is

Single-page marketing/demo site for DeepReach's ego-centric video quality scoring benchmark ("Nexus"). No backend — upload/scoring is simulated client-side. Designed for Vercel deployment.

## Tech Stack

- **Next.js 16.2.2** (App Router, Turbopack)
- **React 19** with TypeScript
- **Tailwind CSS 4** (postcss plugin, `@theme inline` for custom tokens)
- No component library — all UI is custom in `page.tsx` + `globals.css`

## File Map

| File | What it does |
|------|-------------|
| `src/app/page.tsx` | **The entire app.** All sections, components, data, and state in one file (~700 lines). |
| `src/app/globals.css` | Design tokens (CSS variables), Tailwind theme mapping, animations, component classes (`.card-pi`, `.btn-cta`, `.lb-table`, `.tt` tooltips). |
| `src/app/layout.tsx` | Root layout — just metadata + html/body wrapper. |
| `next.config.ts` | Minimal. Add `allowedDevOrigins` for network dev access. |
| `public/nexus-logo.svg` | The NEXVS wordmark logo. Used at 75px in nav and footer. |

## Design Language

- **Warm neutral palette** — no pure white. Background is `#f6f4f0`, cards `#edeae4`.
- **pi.website-style interactions** — offset box-shadows (`2px 2px 0px`) that grow on hover, `rounded-none` (sharp corners), `transition: all 0.15s ease`.
- **lmarena-style leaderboard** — per-cell gold/silver/bronze backgrounds, sortable columns, filter sidebar.
- **Typography**: Inter for body, DM Mono for code/numbers. Loaded via Google Fonts in globals.css.

## Key Patterns

### State lives in `Home()` component
All state (upload, filters, sort, hover) is in the root `Home` component. No global state, no context.

### Leaderboard data is hardcoded
`lbRows` array has 15 rows with mixed rankings per column. All `duration` and `price` values are `null` (shown as `?`). Dataset names are also `?`.

### Pareto chart is pure SVG
No charting library. The `ParetoChart` component renders everything with `<svg>`, `<rect>`, `<text>`, `<path>`. Log-scale X axis. Hover state managed via `useState`. **Do not use `foreignObject`** — it breaks hydration on network access.

### Upload is simulated
`handleFile()` validates type + size (max 100MB), then runs a `setInterval` that increments progress 0→100% over ~3-5 seconds, then sets fake scores. Replace this with real API call when backend is ready.

## Common Tasks

### Add a real dataset to the leaderboard
Edit the `lbRows` array in `page.tsx`. Each row has `overall`, `sharpness`, `detection`, `stability`, `dynamics`, `duration`, `price`. Set values to numbers (rank positions) or `null` for pending.

### Change the color palette
Edit CSS variables in `:root` block in `globals.css`. The `@theme inline` block maps them to Tailwind tokens.

### Connect real scoring backend
Replace the `setInterval` simulation in `handleFile()` with a `fetch()` call. The score panel expects `{ composite, sharpness, detection, stability, speed, position }` — all numbers 0-100.

### Add network dev access
Add your IP to `allowedDevOrigins` in `next.config.ts` and restart dev server. This is a Next.js 16 requirement.

## Do NOT

- Add `foreignObject` inside SVG — breaks hydration on network access
- Use pure white (`#ffffff`) as a section background — design is warm neutrals only
- Split `page.tsx` into many files unless it grows past ~1000 lines — the single-file approach is intentional for this small site
- Add rounded corners to cards/buttons — the design uses `rounded-none` (sharp corners) throughout
