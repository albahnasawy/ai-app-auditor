import { NextRequest, NextResponse } from "next/server";
import type { Locale } from "@verivibe/shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  let body: { url?: string; method?: string; body?: unknown; locale?: Locale } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Send JSON containing a url field / أرسل JSON فيه حقل url" },
      { status: 400 }
    );
  }

  const locale: Locale = body.locale === "en" ? "en" : "ar";
  const rawUrl = (body.url || "").trim();
  let target: URL;
  try {
    target = new URL(rawUrl);
    if (target.protocol !== "http:" && target.protocol !== "https:") {
      throw new Error("bad protocol");
    }
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error:
          locale === "ar"
            ? "الرابط غير صحيح. استخدم رابطاً يبدأ بـ https:// أو http://"
            : "Invalid URL. Use a full URL starting with https:// or http://",
      },
      { status: 400 }
    );
  }

  const method = (body.method || "GET").toUpperCase();
  if (!["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD"].includes(method)) {
    return NextResponse.json(
      {
        ok: false,
        error: locale === "ar" ? "الطريقة غير مدعومة" : "Unsupported HTTP method",
      },
      { status: 400 }
    );
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  const start = Date.now();
  try {
    const res = await fetch(target.toString(), {
      method,
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "VeriVibe-Web/1.0 (server-side probe)",
      },
      body:
        method === "GET" || method === "HEAD"
          ? undefined
          : typeof body.body === "string"
            ? body.body
            : JSON.stringify(body.body ?? {}),
    });
    const text = await res.text();
    return NextResponse.json({
      ok: true,
      url: target.toString(),
      method,
      status: res.status,
      ms: Date.now() - start,
      checkedAt: new Date().toISOString(),
      bodySnippet: text.slice(0, 600),
    });
  } catch (e) {
    return NextResponse.json({
      ok: false,
      url: target.toString(),
      method,
      status: 0,
      ms: Date.now() - start,
      checkedAt: new Date().toISOString(),
      bodySnippet: "",
      error: e instanceof Error ? e.message : locale === "ar" ? "فشل الطلب" : "Request failed",
    });
  } finally {
    clearTimeout(timer);
  }
}
