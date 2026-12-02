import { NextRequest, NextResponse } from "next/server";
import type { Locale } from "@verivibe/shared";
import { SsrfBlockedError, assertSafePublicUrl, safeFetchTimed } from "../_lib/ssrf";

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
  const ar = locale === "ar";
  const rawUrl = (body.url || "").trim();

  let target: URL;
  try {
    target = await assertSafePublicUrl(rawUrl);
  } catch (e) {
    const blocked = e instanceof SsrfBlockedError;
    return NextResponse.json(
      {
        ok: false,
        error: blocked
          ? ar
            ? `تم حظر الرابط لأسباب أمنية (SSRF): ${e.message}`
            : `Target blocked by SSRF policy: ${e.message}`
          : ar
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
        error: ar ? "الطريقة غير مدعومة" : "Unsupported HTTP method",
      },
      { status: 400 }
    );
  }

  const start = Date.now();
  try {
    const res = await safeFetchTimed(
      target.toString(),
      {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body:
          method === "GET" || method === "HEAD"
            ? undefined
            : typeof body.body === "string"
              ? body.body
              : JSON.stringify(body.body ?? {}),
      },
      15000,
      500_000
    );
    return NextResponse.json({
      ok: true,
      url: res.finalUrl,
      method,
      status: res.status,
      ms: res.ms,
      checkedAt: new Date().toISOString(),
      bodySnippet: res.text.slice(0, 600),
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
      error: e instanceof Error ? e.message : ar ? "فشل الطلب" : "Request failed",
    });
  }
}
