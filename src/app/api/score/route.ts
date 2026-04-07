import { NextRequest, NextResponse } from "next/server";

const SCORE_API = process.env.SCORE_API_URL || "http://localhost:8000";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof Blob)) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const upstream = new FormData();
    upstream.append("file", file);

    const res = await fetch(`${SCORE_API}/score`, { method: "POST", body: upstream });
    if (!res.ok) {
      const text = await res.text();
      return NextResponse.json({ error: `Scoring server error: ${res.status} ${text}` }, { status: 502 });
    }
    const data = await res.json();
    return NextResponse.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: `Failed to reach scoring server: ${message}` }, { status: 502 });
  }
}
