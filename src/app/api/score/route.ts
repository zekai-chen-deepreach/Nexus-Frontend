import { NextRequest, NextResponse } from "next/server";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "node:crypto";

const BUCKET = process.env.S3_UPLOADS_BUCKET || "dr-nexus-uploads";
const REGION = process.env.AWS_REGION || "us-west-2";

const s3 = new S3Client({
  region: REGION,
  credentials: process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY
    ? {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      }
    : undefined,
});

export const maxDuration = 30;

/**
 * POST /api/score
 *
 * Returns a presigned PUT URL for the browser to upload a video directly to
 * S3, bypassing Vercel's 4.5 MB serverless function body limit. The browser
 * then PUTs the file to the URL, then calls POST /api/score/commit with the
 * returned s3_key to start scoring.
 *
 * Request body (JSON):
 *   { filename: string, contentType: string }
 *
 * Response:
 *   { upload_url: string, s3_key: string, s3_bucket: string }
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const filename = typeof body.filename === "string" ? body.filename : "video.mp4";
    const contentType =
      typeof body.contentType === "string" ? body.contentType : "video/mp4";

    if (!contentType.startsWith("video/")) {
      return NextResponse.json({ error: "Invalid content type" }, { status: 400 });
    }

    // Sanitize filename: keep only the extension and a safe basename
    const ext = filename.includes(".") ? filename.slice(filename.lastIndexOf(".")) : ".mp4";
    const safeExt = /^\.[a-zA-Z0-9]+$/.test(ext) ? ext : ".mp4";

    const s3_key = `nexus-uploads/${randomUUID()}${safeExt}`;

    const cmd = new PutObjectCommand({
      Bucket: BUCKET,
      Key: s3_key,
      ContentType: contentType,
    });
    const upload_url = await getSignedUrl(s3, cmd, { expiresIn: 3600 });

    return NextResponse.json({
      upload_url,
      s3_key,
      s3_bucket: BUCKET,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { error: `Failed to create upload URL: ${message}` },
      { status: 500 },
    );
  }
}
