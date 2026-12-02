import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const GITHUB_RELEASES_API =
  "https://api.github.com/repos/albahnasawy/ai-app-auditor/releases/latest";

interface GitHubAsset {
  name: string;
  browser_download_url: string;
}

interface GitHubRelease {
  tag_name?: string;
  name?: string;
  body?: string;
  html_url?: string;
  published_at?: string;
  assets?: GitHubAsset[];
}

export async function GET() {
  const token = (process.env.GITHUB_TOKEN || "").trim();
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "VeriVibe-Web/2.0",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const res = await fetch(GITHUB_RELEASES_API, {
      headers,
      cache: "no-store",
    });
    if (!res.ok) {
      return NextResponse.json({ ok: false }, { status: 200 });
    }
    const release = (await res.json()) as GitHubRelease;
    const assets = release.assets || [];
    const exeOrMsi =
      assets.find((a) => a.name.toLowerCase().endsWith(".exe")) ||
      assets.find((a) => a.name.toLowerCase().endsWith(".msi"));

    return NextResponse.json(
      {
        ok: Boolean(release.tag_name),
        version: release.tag_name || "",
        name: release.name || release.tag_name || "",
        notes: (release.body || "").slice(0, 240),
        releaseUrl:
          release.html_url || "https://github.com/albahnasawy/ai-app-auditor/releases/latest",
        downloadUrl: exeOrMsi ? "/api/download-windows" : release.html_url || "/api/download-windows",
        hasInstaller: Boolean(exeOrMsi),
        publishedAt: release.published_at || "",
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
