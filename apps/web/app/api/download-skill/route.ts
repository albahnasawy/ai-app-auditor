import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SKILL_ARCHIVE_URL =
  "https://github.com/albahnasawy/ai-app-auditor-skill/archive/refs/heads/main.zip";

export async function GET() {
  return NextResponse.redirect(SKILL_ARCHIVE_URL, {
    status: 302,
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
