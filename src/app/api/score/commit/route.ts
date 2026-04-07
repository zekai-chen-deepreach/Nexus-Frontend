import { NextRequest, NextResponse } from "next/server";

const SCORE_API = process.env.SCORE_API_URL || "http://localhost:8000";

export const maxDuration = 30;

/**
 * POST /api/score/commit
 *
 * After the browser PUTs the file directly to S3 via the presigned URL from
 * /api/score, it calls this endpoint with the s3_key to start scoring.
 *
 * Request body (JSON):
 *   { s3_bucket: string, s3_key: string, filename?: string }
 *
 * Response:
 *   { job_id: string, queue_position: number }
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    if (!body.s3_bucket || !body.s3_key) {
      return NextResponse.json(
        { error: "s3_bucket and s3_key are required" },
        { status: 400 },
      );
    }

    const res = await fetch(`${SCORE_API}/score/commit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        s3_bucket: body.s3_bucket,
        s3_key: body.s3_key,
        filename: body.filename ?? null,
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      return NextResponse.json(
        { error: `Scoring server error: ${res.status} ${text}` },
        { status: 502 },
      );
    }
    const data = await res.json();
    return NextResponse.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { error: `Failed to commit job: ${message}` },
      { status: 502 },
    );
  }
}
