# Nexus Frontend — Integration Handoff

Guide for integrating this standalone Next.js app into the DeepReach company website, and for swapping the current dev scoring backend with the production AWS (S3 + DB + queue) pipeline.

---

## 1. What this repo is

A single-page Next.js 16 app that lets users upload a short ego-centric video and receive a "quality score" for robot-manipulation pretraining suitability. It also shows:

- A scoring-criteria explainer
- A placeholder leaderboard (sortable table + Pareto chart toggle) with filter sidebar
- A live date + placeholder counts (evaluations / datasets) under the leaderboard heading

Design language and interaction patterns are covered in `CLAUDE.md`. This doc only covers **integration** and **backend wiring**.

Public demo currently at: **https://nexus-frontend-liard.vercel.app**

---

## 2. Current architecture (dev)

```
 Browser
   │
   ▼
 Next.js app (Vercel or local dev)
   │  POST /api/score     → uploads the file, proxies to FastAPI
   │  GET  /api/status/id → polls job status, proxies to FastAPI
   ▼
 Next.js API routes  (src/app/api/score, src/app/api/status/[id])
   │  forwards to ${SCORE_API_URL}/score and /status/{id}
   ▼
 FastAPI scoring server (EC2 g4dn.xlarge, us-west-2)
   │  single-worker in-memory job queue
   │  YOLO hand detector + face detector loaded once at startup
   │  runs data/tools/filter_clips.py pipeline
   ▼
 JSON scores: { composite, sharpness, detection, face, stability, speed, position }
```

Key points:

- **Server-to-server proxy.** The browser never talks to the FastAPI server directly. This avoids CORS problems, hides the backend URL from the client, and means mixed-content (Vercel HTTPS → EC2 HTTP) is fine because the Next.js server makes the request.
- **Async job flow.** POST `/score` returns a `job_id` and a `queue_position` immediately. The frontend polls `GET /status/{job_id}` every second until `state === "done" | "error"`.
- **`SCORE_API_URL`** env var selects the backend host. Defaults to `http://localhost:8000`. Set it in Vercel project settings (or `.env.local`) to the production endpoint once AWS is wired up.

---

## 3. Frontend contract (what the API must look like)

This is the **only** part you have to keep compatible when swapping in the AWS backend. Everything else can change.

### 3.1 Submit a job

```
POST /api/score
Content-Type: multipart/form-data
Body: file=<video blob, field name "file">

Response 200:
{
  "job_id": "abc123…",
  "queue_position": 0
}
```

`queue_position` is **the number of videos that must finish before this one starts** (i.e. including the currently running one). So:
- `0` = this job is about to start immediately (or is already running)
- `1` = one video is ahead of you (the one currently running)
- `N` = N videos ahead

The frontend displays "**N video(s) ahead of you**" only when `queue_position > 0`.

Errors should return a JSON body with an `error` field and a non-2xx status:

```
{ "error": "Human-readable message" }
```

### 3.2 Poll status

```
GET /api/status/{job_id}

Response 200:
{
  "job_id": "abc123…",
  "state": "queued" | "running" | "done" | "error",
  "queue_position": 0,           // same meaning as above; 0 when running/done
  "result": { ... } | null,      // filled when state === "done"
  "error": "message" | null      // filled when state === "error"
}
```

The `result` object must have exactly these integer fields (0-100):

```json
{
  "composite":  75,
  "sharpness":  82,
  "detection":  91,
  "face":       100,
  "stability":  64,
  "speed":      73,
  "position":   88
}
```

Semantics:
- `composite` — overall weighted score. Forced to `0` if a human face is detected.
- `sharpness`, `detection`, `stability`, `speed`, `position` — sub-scores, scaled so their average roughly equals `composite` (but the relative ordering is what matters for the UI bars).
- `face` — binary. `100` = clean, `0` = face detected. When `face === 0`, the frontend shows a prominent **"Human Face Detected!"** warning, hides the score ring, and does not animate the sub-score bars up from zero (they stay empty because composite is 0).

If the job expires or was never seen, return **404**:

```
{ "error": "Job not found (may have expired)" }
```

Jobs are allowed to be garbage-collected some time after completion (dev server uses 10 minutes). The frontend tolerates this: if polling gets a 404 it will just stop and show the error.

### 3.3 Polling cadence and progress bar

The frontend:
1. Submits the file and gets a `job_id`.
2. Polls `/api/status/{job_id}` every **1 second**.
3. While `state === "queued"` and `queue_position > 0`: shows "Waiting in queue · N videos ahead of you".
4. When `state === "running"` (or `queued && position === 0`): starts a synthetic progress-bar ramp toward 99% based on a client-side estimate of scoring time (`rate ≈ 1.0 + 1.6 × megapixels`, plus a small bonus for videos longer than 15 s). The ramp is purely visual — the backend does not have to report real progress.
5. When `state === "done"`: jumps to 100% and reveals the scores.

So the backend **does not need a progress endpoint**. The status endpoint just has to flip between the four states at the right times.

### 3.4 Client-side limits (enforced before upload)

These are already enforced by the frontend before it even calls `/api/score`, so the backend can trust incoming files to roughly obey them but should still validate on its own:

| Limit | Value | Where |
|---|---|---|
| File size | ≤ 50 MB | `handleFile()` in `page.tsx`, `MAX_FILE_SIZE` |
| Resolution | ≤ 1920 × 1080 | probed via `<video>` element metadata |
| MIME type | `video/*` | `file.type` check |

---

## 4. Files that matter for integration

```
src/app/
├── page.tsx                  # Single-file app. Upload + score UI is in the Home() component.
├── api/
│   ├── score/route.ts        # POST proxy → ${SCORE_API_URL}/score
│   └── status/[id]/route.ts  # GET proxy  → ${SCORE_API_URL}/status/{id}
├── layout.tsx                # Metadata only
└── globals.css               # Design tokens (CSS variables), animations

next.config.ts                # Contains allowedDevOrigins for network dev access
public/nexus-logo.svg         # Wordmark used in nav + footer
```

The entire upload/scoring flow lives in `Home()` in `page.tsx`. Grep for `handleFile` and `estimateAndUpload`.

---

## 5. Embedding into the company website

The end state is: clicking **"Try with your data"** on the DeepReach landing page opens this Nexus experience.

### 5.1 Simplest option — iframe the Vercel deployment

The Vercel build is fully self-contained and doesn't need any secrets. You can drop it straight into an iframe:

```html
<iframe
  src="https://nexus-frontend-liard.vercel.app"
  title="Nexus — Ego-Centric Video Quality Scoring"
  style="width: 100%; height: 100vh; border: 0;"
  allow="clipboard-write"
/>
```

Use this if you want to keep Nexus deploys independent from the main site.

### 5.2 Inline option — mount the page inside the monorepo

If the company site is also Next.js and you want a single deploy:

1. Copy `src/app/page.tsx` to something like `src/app/nexus/page.tsx` in the company site repo.
2. Copy the two API routes to `src/app/api/nexus/score/route.ts` and `src/app/api/nexus/status/[id]/route.ts` — and update the `fetch` paths in `page.tsx` to match the new route prefix (search for `"/api/score"` and `"/api/status/"`).
3. Merge the CSS variables from `src/app/globals.css` into the site's global stylesheet. The variables are namespaced cleanly (`--surface-primary`, `--cta-bg`, etc.) so they shouldn't clash, but the `@theme inline` block uses Tailwind 4 — check the host site's Tailwind version is compatible.
4. Copy `public/nexus-logo.svg` into the host site's `public/` directory.
5. Set `SCORE_API_URL` in the host site's environment variables.

The landing page's "Try with your data" button then just routes to `/nexus`.

### 5.3 Styling assumptions

The design is intentionally sharp-cornered (`rounded-none`), warm-neutral (no pure white), and uses pi.website-style offset shadows that grow on hover (`2px 2px → 4px 4px`). It should sit cleanly inside the existing DeepReach site since both use the same warm palette and Inter typography. See `CLAUDE.md` for the full design rules.

---

## 6. Swapping in the production AWS backend

The current FastAPI server is a single-box dev backend. The production pipeline should be:

```
 Browser → Next.js API route → S3 presigned upload
                              → DB insert (jobs table, state=queued)
                              → worker picks up job, processes, writes result
                              → frontend polls /api/status/{id} which reads DB
```

### 6.1 What the Next.js API routes need to do

**`POST /api/score`** (replace `src/app/api/score/route.ts`):

1. Receive the video file from the browser (the frontend sends it as multipart).
2. Generate a `job_id` (uuid).
3. Upload the file to S3 under a key like `nexus-uploads/{job_id}/{original_filename}`.
4. Insert a row into the jobs table:
   ```
   jobs (
     job_id       TEXT PRIMARY KEY,
     state        TEXT NOT NULL,   -- queued | running | done | error
     s3_key       TEXT NOT NULL,
     submitted_at TIMESTAMPTZ,
     started_at   TIMESTAMPTZ,
     finished_at  TIMESTAMPTZ,
     result       JSONB,
     error        TEXT
   )
   ```
5. Optionally push to SQS / whatever queue the existing worker listens on.
6. Compute `queue_position`: `SELECT COUNT(*) FROM jobs WHERE state IN ('queued', 'running') AND submitted_at < NOW()` (or use a row-number window function for correctness under concurrency).
7. Return `{ job_id, queue_position }`.

**`GET /api/status/[id]`** (replace `src/app/api/status/[id]/route.ts`):

1. Look up the row in the jobs table.
2. If not found → 404 with `{ error: "Job not found" }`.
3. If found, compute `queue_position` as above, but only count rows that are ahead of this one (`submitted_at < this.submitted_at AND state IN ('queued', 'running')` plus `1` if this job is itself in the running state and you want that to show as 0 — see the existing dev server for the exact convention).
4. Return `{ job_id, state, queue_position, result, error }`.

**Alternative** — if you'd rather put the S3 upload on the client side, the flow becomes:

1. `POST /api/score` (no file body) → returns `{ job_id, upload_url }` (presigned PUT URL).
2. Browser `PUT`s the video directly to S3.
3. Browser `POST /api/score/commit` → inserts the job row and queues it.
4. Polling is the same.

If you take this route you'll need to change the frontend upload code in `handleFile` / `estimateAndUpload` in `page.tsx` — currently it does a single multipart POST to `/api/score`. Ping me or see the existing XHR flow for the shape.

### 6.2 What the worker has to return

Whatever worker picks up jobs from the queue must write exactly this shape into `jobs.result`:

```json
{
  "composite":  75,
  "sharpness":  82,
  "detection":  91,
  "face":       100,
  "stability":  64,
  "speed":      73,
  "position":   88
}
```

All integers 0-100. See §3.2 for semantics. The existing dev server (`api_server.py` on the EC2 box) can be used as a reference worker implementation — grep for `_score_video_path`.

### 6.3 Things the frontend does NOT care about

- How the queue is implemented (SQS, Redis, DB polling, whatever).
- How the worker scales.
- Whether scoring runs on GPU or CPU.
- Whether files are deleted from S3 after scoring (recommend: yes, after some retention period).
- Any authentication. If you need to gate this endpoint add auth at the Next.js layer and the existing UI will work unchanged — it just uses `fetch` with default credentials.

So the integration work is really just: **implement `/api/score` and `/api/status/[id]` that return the shapes in §3**.

---

## 7. Things to watch out for

- **Face detection short-circuit.** The current dev backend does a fast pre-pass with OpenCV to detect faces before running the full pipeline. If 3 consecutive sampled frames (~0.5 s) contain a face, it returns `{composite: 0, face: 0, …}` in ~6 seconds instead of the usual 60 seconds. Keep this optimization if you can — it's a huge win for rejected videos.
- **Video duration / resolution probe.** The frontend reads `videoWidth`/`videoHeight` from a `<video>` element to estimate scoring time. This is purely cosmetic (drives the progress bar) and can be ignored by the backend.
- **File is uploaded twice.** Currently the browser sends the file to the Next.js API route, which re-POSTs it to FastAPI. This doubles bandwidth but keeps the browser ignorant of the backend. If you switch to S3 presigned uploads, the file goes straight from browser to S3 and this double-hop goes away.
- **Progress bar is a lie.** It's a client-side asymptotic curve based on an estimate. The backend never reports real progress. Don't bother adding a progress endpoint — it won't improve the UX.
- **Polling cost.** The frontend polls once per second while a job is in flight. At scale this is fine (GET on a single DB row) but be aware. If you want, you can swap polling for SSE or WebSockets without touching anything else in the page — just change the `setInterval` block in `estimateAndUpload`.
- **`allowedDevOrigins`.** Next.js 16 blocks cross-origin dev requests by default. If you run `npm run dev` and hit it from another device on the LAN, add the IP to `allowedDevOrigins` in `next.config.ts`. Not relevant in production.
- **Vercel function timeout.** The current `/api/score` route has `export const maxDuration = 60`. On Vercel Hobby this caps at 60s; on Pro it can go higher. Since the route now returns immediately (job is async), 60s is plenty — the long waits happen in the worker, not in the HTTP request. Keep this in mind if you change the flow back to synchronous scoring.

---

## 8. Quick sanity checklist for the integration agent

- [ ] Next.js app builds cleanly (`npm run build`).
- [ ] `POST /api/score` with a ≤50 MB video returns `{job_id, queue_position}`.
- [ ] `GET /api/status/{job_id}` returns the right shape in all four states (queued, running, done, error).
- [ ] Uploading a video with a face produces `face: 0` and the UI shows "Human Face Detected!".
- [ ] Uploading a clean 1080p video produces non-zero scores after ~60-70 seconds.
- [ ] Opening the page on two tabs at the same time: second tab shows "1 video ahead of you".
- [ ] The "Try with your data" button on the landing page routes here (iframe or inline mount).
- [ ] `SCORE_API_URL` (or equivalent) is set in the Vercel environment.

When you're done with the integration, feel free to delete this file — it's only useful during the handoff.
