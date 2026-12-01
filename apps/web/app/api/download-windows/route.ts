import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const GITHUB_RELEASES_API =
  "https://api.github.com/repos/albahnasawy/ai-app-auditor/releases/latest";

interface GitHubAsset {
  name: string;
  size: number;
  url: string;
  browser_download_url: string;
}

interface GitHubRelease {
  tag_name?: string;
  assets?: GitHubAsset[];
}

export async function GET(req: NextRequest) {
  const checkOnly = req.nextUrl.searchParams.get("check") === "1";

  const customUrl = (process.env.WINDOWS_INSTALLER_URL || "").trim();
  if (customUrl) {
    if (checkOnly) {
      return NextResponse.json({
        available: true,
        version: "latest",
        filename: "VeriVibe-Setup.exe",
      });
    }
    return NextResponse.redirect(customUrl, 302);
  }

  const token = (process.env.GITHUB_TOKEN || "").trim();
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "VeriVibe-Web/1.0",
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
      return NextResponse.json(
        { ok: false, available: false },
        { status: checkOnly ? 200 : 503 }
      );
    }

    const release = (await res.json()) as GitHubRelease;
    const assets = release.assets || [];
    const exeAsset = assets.find((a) => a.name.toLowerCase().endsWith(".exe"));
    const msiAsset = assets.find((a) => a.name.toLowerCase().endsWith(".msi"));
    const picked = exeAsset || msiAsset;

    if (!picked) {
      return NextResponse.json(
        { ok: false, available: false },
        { status: checkOnly ? 200 : 503 }
      );
    }

    if (checkOnly) {
      return NextResponse.json({
        available: true,
        version: release.tag_name || "latest",
        filename: picked.name,
        size: picked.size,
      });
    }

    // If a private-repo GITHUB_TOKEN is configured, stream the asset directly so the browser never needs GitHub auth
    if (token) {
      const fileRes = await fetch(picked.url, {
        headers: {
          Accept: "application/octet-stream",
          Authorization: `Bearer ${token}`,
          "User-Agent": "VeriVibe-Web/1.0",
        },
        redirect: "follow",
      });
      if (!fileRes.ok || !fileRes.body) {
        return NextResponse.json({ ok: false, available: false }, { status: 503 });
      }
      return new NextResponse(fileRes.body, {
        status: 200,
        headers: {
          "Content-Type": "application/octet-stream",
          "Content-Disposition": `attachment; filename="${picked.name}"`,
          ...(picked.size ? { "Content-Length": String(picked.size) } : {}),
        },
      });
    }

    return NextResponse.redirect(picked.browser_download_url, 302);
  } catch {
    return NextResponse.json(
      { ok: false, available: false },
      { status: checkOnly ? 200 : 503 }
    );
  }
}
