# Nexus Frontend

Ego-centric video quality scoring benchmark by DeepReach. Built with Next.js 16 + TypeScript + Tailwind CSS 4.

## Quick Start

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # Production build
```

## Project Structure

```
src/app/
├── page.tsx       # Single-page app — all sections in one file
├── layout.tsx     # Root layout (metadata, html/body)
├── globals.css    # Design tokens, animations, component styles
└── favicon.ico

public/
├── nexus-logo.svg # Main logo (used in nav + footer)
└── nexus-logo.jpg # Fallback logo (JPG version)
```

## Architecture

This is a single-page static site with no backend. Everything lives in `src/app/page.tsx`.

### Page Sections (top to bottom)

1. **Nav** — Fixed top bar with Nexus logo (75px) + section links (Criteria, Demo, Leaderboard) + "Try it" CTA
2. **Hero** — Title "Ego-Centric Video Quality Scoring" + subtitle + two CTAs
3. **Scoring Criteria** — 6 cards from the actual filtering algorithm:
   - Image Sharpness (Laplacian Z-score)
   - Hand Detection (YOLO confidence + ratio)
   - Camera Motion (Lucas-Kanade optical flow)
   - Hand Speed (centroid displacement)
   - Hand Count (L+R handedness)
   - Hand Position (vertical constraint)
4. **Demo** — Video upload zone (drag & drop or click, max 100MB) + score output panel with circular gauge and sub-score bars. Processing shows animated progress bar. Currently simulated — no real backend scoring.
5. **Leaderboard** — 15-row dataset ranking table with:
   - Per-cell gold/silver/bronze coloring (lmarena style)
   - Sortable columns (Overall, Sharpness, Detection, Stability, Dynamics, Duration, Price)
   - Left sidebar filters: View as (Ranking/Pareto), License Type, Rank by, Score/Price/Duration range sliders
   - Stats bar: live date + placeholder evaluation/dataset counts
   - All dataset names are `?` placeholders (evaluations pending)
6. **Pareto Frontier** — SVG scatter chart (toggle via sidebar "View as > Pareto"):
   - 15 frontier datasets connected by step-line
   - ~40 anonymous scatter points as background
   - Right legend panel with frontier dataset list
   - Hover tooltips on all points
7. **Footer** — Nexus logo (75px) + copyright

### Design System

**Palette** — lmarena-inspired warm neutrals (no pure white):
- `--surface-primary: #f6f4f0` (page bg)
- `--surface-secondary: #edeae4` (cards)
- `--surface-tertiary: #e4e0d9` (deeper)
- `--cta-bg: #252523` (buttons, dark elements)
- `--accent: #0d9aa5` (teal, minimal use)

**Typography**: Inter (body) + DM Mono (code/numbers)

**Interactions**: pi.website-style offset shadows (`2px 2px 0px`) that grow on hover (`4px 4px 0px`), sharp corners throughout, `transition: all 0.15s ease`

### Key Design Decisions

- **All sections use the same background** (`surface-primary`) — no alternating color blocks
- **Leaderboard cell coloring** is per-cell based on rank value, not per-row
- **Score output starts empty** (dash) until a video is uploaded
- **Pareto chart uses pure SVG** (no foreignObject) for SSR compatibility across network access
- **`allowedDevOrigins`** in `next.config.ts` is needed for network device dev access (Next.js 16 security)

## Scoring Algorithm Reference

The criteria and metrics displayed on this page come from the actual filtering pipeline at `/Zekai_code/filtering/`. Key files:

- `data/tools/filter_clips.py` — Main algorithm (clip-level + per-frame filtering)
- `data/tools/utils_hawor.py` — YOLO hand detection integration

Two-pass architecture:
1. **Clip-level filter** (stride=3, fast): sharpness p10, hand ratio, median confidence, track continuity
2. **Per-frame filter** (fine-grained): 6 quality gates combined via AND logic

## Network Access in Dev

Next.js 16 blocks cross-origin dev requests by default. To access from other devices on your network, add the IP to `next.config.ts`:

```ts
const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.1.225"],  // your network IP
};
```

Then restart `npm run dev`.

## Deployment

Designed for Vercel. Connect the repo and deploy — no environment variables needed.

For company site integration: this page is intended to be linked from the DeepReach landing page's "Try with your data" button.

## TODO

- [ ] Connect video upload to actual scoring backend
- [ ] Fill in real dataset names and evaluation scores in leaderboard
- [ ] Add real Pareto data once benchmarks are complete
- [ ] Pipeline visualization section (removed by request, may return)
