import { NextRequest, NextResponse } from "next/server";
import {
  SECRET_PATTERNS,
  buildFixPrompt,
  computeReadiness,
  stripEncodedBlocks,
  type Finding,
  type Locale,
} from "@verivibe/shared";
import { SsrfBlockedError, assertSafePublicUrl, safeFetchTimed } from "../_lib/ssrf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const startedAt = new Date().toISOString();
  let body: { url?: string; locale?: Locale } = {};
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

  const url = target.toString();
  const origin = target.origin;
  const findings: Finding[] = [];
  let passed = 0;
  let total = 0;

  const push = (f: Finding, ok: boolean) => {
    findings.push(f);
    total += 1;
    if (ok) passed += 1;
  };

  // 1. Main fetch — live
  let html = "";
  let mainStatus = 0;
  let mainMs = 0;
  let headers = new Headers();

  try {
    const r = await safeFetchTimed(url);
    mainStatus = r.status;
    mainMs = r.ms;
    headers = r.headers;
    html = r.text.slice(0, 500_000);
    const ok = r.status >= 200 && r.status < 400;
    const title = ok
      ? ar
        ? "الموقع يفتح ويرد بنجاح"
        : "Site is reachable and responds cleanly"
      : ar
        ? "الموقع لا يرد برمز نجاح"
        : "Site did not return a success status code";
    const evidence = `GET ${url} -> ${r.status} (${r.ms}ms)`;
    const fix = ok
      ? [ar ? "لا إجراء مطلوب." : "No action needed."]
      : ar
        ? [
            "تأكد أن النشر مكتمل وأن الرابط صحيح",
            "افتح الرابط في متصفح واقرأ رسالة الخطأ",
            "أعد الفحص الحي من VeriVibe وسجل كود الرد",
          ]
        : [
            "Verify deployment succeeded and URL is correct",
            "Open the URL in a browser and inspect the error response",
            "Re-run the live audit and record the status code",
          ];
    push(
      {
        id: "reach",
        pillar: "operation",
        title,
        severity: ok ? "pass" : "high",
        kind: "live",
        evidence,
        fix,
        prompt: buildFixPrompt(locale, url, title, evidence, fix),
      },
      ok
    );
  } catch (e) {
    const msg = e instanceof Error ? e.message : ar ? "خطأ" : "Error";
    const title = ar ? "الموقع لم يرد على طلب الفحص" : "Site failed to respond to live probe";
    const evidence = `GET ${url} -> ${ar ? "فشل الطلب" : "Request failed"} (${msg})`;
    const fix = ar
      ? ["تأكد أن الموقع منشور والرابط صحيح", "أعد الفحص الحي وسجل كود الرد"]
      : ["Confirm the site is deployed and reachable", "Re-run the live audit"];
    push(
      {
        id: "reach",
        pillar: "operation",
        title,
        severity: "high",
        kind: "live",
        evidence,
        fix,
        prompt: buildFixPrompt(locale, url, title, evidence, fix),
      },
      false
    );
  }

  // 2. Security headers — live
  if (mainStatus > 0) {
    const missing: string[] = [];
    if (!headers.get("content-security-policy")) missing.push("Content-Security-Policy");
    if (!headers.get("strict-transport-security")) missing.push("Strict-Transport-Security");
    if (!headers.get("x-frame-options")) missing.push("X-Frame-Options");
    if (!headers.get("x-content-type-options")) missing.push("X-Content-Type-Options");
    if (!headers.get("referrer-policy")) missing.push("Referrer-Policy");
    const ok = missing.length === 0;
    const title = ok
      ? ar
        ? "ترويسات الأمان الأساسية موجودة (OWASP A05)"
        : "Core OWASP security headers are present"
      : ar
        ? `ترويسات أمان ناقصة (OWASP A05): ${missing.join("، ")}`
        : `Missing OWASP security headers: ${missing.join(", ")}`;
    const evidence = ar
      ? `GET ${url} -> ${mainStatus} في ${mainMs}ms. CSP=${headers.get("content-security-policy") ? "موجودة" : "غائبة"}، HSTS=${headers.get("strict-transport-security") ? "موجودة" : "غائبة"}، X-Frame-Options=${headers.get("x-frame-options") ? "موجودة" : "غائبة"}، X-Content-Type-Options=${headers.get("x-content-type-options") ? "موجودة" : "غائبة"}، Referrer-Policy=${headers.get("referrer-policy") ? "موجودة" : "غائبة"}`
      : `GET ${url} -> ${mainStatus} in ${mainMs}ms. CSP=${headers.get("content-security-policy") ? "present" : "missing"}, HSTS=${headers.get("strict-transport-security") ? "present" : "missing"}, X-Frame-Options=${headers.get("x-frame-options") ? "present" : "missing"}, X-Content-Type-Options=${headers.get("x-content-type-options") ? "present" : "missing"}, Referrer-Policy=${headers.get("referrer-policy") ? "present" : "missing"}`;
    const fix = ok
      ? [ar ? "لا إجراء مطلوب." : "No action needed."]
      : ar
        ? [
            "أضف ترويسات الأمان الناقصة من إعدادات الاستضافة أو middleware",
            "أعد تحميل الموقع وتأكد من ظهور الترويسات",
            "أعد الفحص الحي وسجل الترويسات الموجودة",
          ]
        : [
            "Configure the missing security headers in hosting settings or server middleware",
            "Redeploy and verify headers in response",
            "Re-run the live audit to confirm",
          ];
    push(
      {
        id: "headers",
        pillar: "security",
        title,
        severity: ok ? "pass" : "medium",
        kind: "live",
        evidence,
        fix,
        prompt: buildFixPrompt(locale, url, title, evidence, fix),
      },
      ok
    );

    // 2b. Cookie flags check (OWASP A07) — live if Set-Cookie present
    const setCookie = headers.get("set-cookie");
    if (setCookie) {
      const lowerCookie = setCookie.toLowerCase();
      const missingCookieFlags: string[] = [];
      if (!lowerCookie.includes("httponly")) missingCookieFlags.push("HttpOnly");
      if (!lowerCookie.includes("secure")) missingCookieFlags.push("Secure");
      if (!lowerCookie.includes("samesite=")) missingCookieFlags.push("SameSite");
      const cookieOk = missingCookieFlags.length === 0;
      const cookieTitle = cookieOk
        ? ar
          ? "كوكيز الجلسة مضبوطة بأعلام الأمان (OWASP A07)"
          : "Response cookies include HttpOnly, Secure, and SameSite flags"
        : ar
          ? `كوكيز بدون أعلام أمان كاملة (OWASP A07): ينقصها ${missingCookieFlags.join("، ")}`
          : `Cookies missing security flags (OWASP A07): ${missingCookieFlags.join(", ")}`;
      const cookieEvidence = ar
        ? `رصد ترويسة Set-Cookie في الرد من ${url}. الأعلام المفقودة: ${cookieOk ? "لا يوجد" : missingCookieFlags.join("، ")}`
        : `Observed Set-Cookie header from ${url}. Missing flags: ${cookieOk ? "none" : missingCookieFlags.join(", ")}`;
      const cookieFix = cookieOk
        ? [ar ? "لا إجراء مطلوب." : "No action needed."]
        : ar
          ? [
              "اضبط HttpOnly و Secure و SameSite=Lax أو Strict على كوكيز الجلسة والمصادقة",
              "أعد الفحص الحي وتأكد من اختفاء التحذير",
            ]
          : [
              "Set HttpOnly, Secure, and SameSite=Lax/Strict on session and auth cookies",
              "Re-run the live audit to verify",
            ];
      push(
        {
          id: "cookies",
          pillar: "security",
          title: cookieTitle,
          severity: cookieOk ? "pass" : "medium",
          kind: "live",
          evidence: cookieEvidence,
          fix: cookieFix,
          prompt: buildFixPrompt(locale, url, cookieTitle, cookieEvidence, cookieFix),
        },
        cookieOk
      );
    }
  }

  // 3. robots.txt — live
  try {
    const r = await safeFetchTimed(`${origin}/robots.txt`);
    const disallowsAdmin = /Disallow:\s*\/admin/i.test(r.text);
    const exists = r.status === 200;
    const ok = exists && disallowsAdmin;
    const title = exists
      ? disallowsAdmin
        ? ar
          ? "ملف robots.txt موجود ويمنع مسار الأدمن"
          : "robots.txt exists and disallows /admin"
        : ar
          ? "ملف robots.txt موجود لكنه لا يمنع مسار الأدمن"
          : "robots.txt exists but does not disallow /admin"
      : ar
        ? "لا يوجد ملف robots.txt"
        : "No robots.txt file found";
    const evidence = `GET ${origin}/robots.txt -> ${r.status} (${r.ms}ms)`;
    const fix = ok
      ? [ar ? "لا إجراء مطلوب." : "No action needed."]
      : ar
        ? [
            "أضف ملف robots.txt في جذر الموقع",
            "امنع فيه مسارات الأدمن والواجهات البرمجية (/admin و /api/)",
            "أعد الفحص الحي وتأكد أنه يرجع 200",
          ]
        : [
            "Add a robots.txt file at the site root",
            "Disallow /admin and /api/ routes",
            "Re-run the live audit to verify HTTP 200",
          ];
    push(
      {
        id: "robots",
        pillar: "security",
        title,
        severity: ok ? "pass" : "low",
        kind: "live",
        evidence,
        fix,
        prompt: buildFixPrompt(locale, url, title, evidence, fix),
      },
      ok
    );
  } catch {
    const title = ar ? "تعذر فحص ملف robots.txt" : "Could not probe robots.txt";
    const evidence = `GET ${origin}/robots.txt -> ${ar ? "فشل الطلب" : "Request failed"}`;
    const fix = ar
      ? ["تأكد أن الموقع يرد ثم أعد الفحص."]
      : ["Confirm the site responds, then re-run."];
    push(
      {
        id: "robots",
        pillar: "security",
        title,
        severity: "low",
        kind: "live",
        evidence,
        fix,
        prompt: buildFixPrompt(locale, url, title, evidence, fix),
      },
      false
    );
  }

  // 4. Secrets in published HTML — code evidence
  if (html) {
    const cleaned = stripEncodedBlocks(html);
    const found: string[] = [];
    for (const p of SECRET_PATTERNS) {
      if (p.re.test(cleaned)) found.push(ar ? p.arName : p.enName);
    }
    const ok = found.length === 0;
    const title = ok
      ? ar
        ? "لا أسرار مكشوفة بأنماط معروفة في الصفحة المنشورة"
        : "No known secret patterns exposed in published HTML"
      : ar
        ? `أسرار محتملة مكشوفة: ${found.join("، ")}`
        : `Potential exposed secrets: ${found.join(", ")}`;
    const evidence = ar
      ? `فحص أنماط أسرار بحدود كلمة واضحة على HTML الصفحة (${html.length} حرفاً) بعد حذف كتل data: و base64 الطويلة. النتيجة: ${ok ? "لا تطابق" : found.join("، ")}`
      : `Scanned published HTML (${html.length} chars) with word-boundary secret rules after stripping data: URIs and long base64 blocks. Result: ${ok ? "no matches" : found.join(", ")}`;
    const fix = ok
      ? [ar ? "لا إجراء مطلوب." : "No action needed."]
      : ar
        ? [
            "احذف السر من الكود المنشور فوراً",
            "دوّر السر من لوحة الخدمة وليس من الكود",
            "أعد الفحص الحي وتأكد من اختفاء التطابق",
          ]
        : [
            "Remove the exposed secret from client/published code immediately",
            "Rotate the key inside the provider dashboard",
            "Re-run the audit to confirm zero matches",
          ];
    push(
      {
        id: "secrets",
        pillar: "security",
        title,
        severity: ok ? "pass" : "critical",
        kind: "code",
        evidence,
        fix,
        prompt: buildFixPrompt(locale, url, title, evidence, fix),
      },
      ok
    );
  }

  // 5. /admin page — live
  try {
    const r = await safeFetchTimed(`${origin}/admin`);
    const hasPasswordField = /type=["']password["']/i.test(r.text);
    const hasDataLeak =
      /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(r.text) &&
      !/placeholder|example/i.test(r.text.slice(0, 2000));
    const ok = r.status === 404 || r.status === 401 || r.status === 403 || (r.status === 200 && hasPasswordField && !hasDataLeak);
    const title =
      r.status === 404 || r.status === 401 || r.status === 403
        ? ar
          ? "صفحة الأدمن محمية أو غير مكشوفة علناً"
          : "Admin route is protected or not publicly exposed"
        : r.status === 200 && hasPasswordField && !hasDataLeak
          ? ar
            ? "صفحة الأدمن واجهة دخول فقط بلا بيانات مكشوفة"
            : "Admin page is a login gate with no leaked data"
          : r.status === 200
            ? ar
              ? "صفحة الأدمن ترجع 200 وتحتاج مراجعة يدوية لمحتواها"
              : "Admin page returns 200 and needs manual content review"
            : ar
              ? `صفحة الأدمن ترجع ${r.status}`
              : `Admin route returned HTTP ${r.status}`;
    const evidence = ar
      ? `GET ${origin}/admin -> ${r.status} في ${r.ms}ms. حقل كلمة سر: ${hasPasswordField ? "موجود" : "غير موجود"}. بيانات ظاهرة: ${hasDataLeak ? "محتملة" : "لا"}`
      : `GET ${origin}/admin -> ${r.status} in ${r.ms}ms. Password input: ${hasPasswordField ? "present" : "absent"}. Visible email/data leak: ${hasDataLeak ? "possible" : "no"}`;
    const fix =
      r.status === 200 && hasDataLeak
        ? ar
          ? [
              "افتح صفحة الأدمن من غير دخول وافحص هل تظهر بيانات",
              "اقفل المسار على السيرفر قبل إرسال أي بيانات",
              "أعد الفحص الحي وسجل كود الرد",
            ]
          : [
              "Open /admin without authentication and inspect rendered data",
              "Enforce server-side session checks before rendering admin data",
              "Re-run the live audit to verify",
            ]
        : [ar ? "لا إجراء مطلوب إلا إذا ظهرت بيانات من غير دخول." : "No action required unless data appears without login."];
    push(
      {
        id: "admin-page",
        pillar: "security",
        title,
        severity: r.status === 200 && hasDataLeak ? "high" : "pass",
        kind: "live",
        evidence,
        fix,
        prompt: buildFixPrompt(locale, url, title, evidence, fix),
      },
      ok
    );
  } catch {
    const title = ar ? "تعذر فحص صفحة الأدمن" : "Could not probe /admin route";
    const evidence = `GET ${origin}/admin -> ${ar ? "فشل الطلب" : "Request failed"}`;
    const fix = [ar ? "أعد الفحص لاحقاً." : "Re-run the check later."];
    push(
      {
        id: "admin-page",
        pillar: "security",
        title,
        severity: "low",
        kind: "live",
        evidence,
        fix,
        prompt: buildFixPrompt(locale, url, title, evidence, fix),
      },
      false
    );
  }

  // 6. Persistence signals — code evidence only
  if (html) {
    const usesLocalStorage = /localStorage|sessionStorage|indexedDB/.test(html);
    const usesFetch = /fetch\(|XMLHttpRequest|axios|supabase|createClient/.test(html);
    const ok = usesFetch;
    const title = usesFetch
      ? ar
        ? "الكود المنشور يشير إلى اتصال بسيرفر (دليل كود، غير مؤكد حياً)"
        : "Published HTML references server requests (code evidence, unconfirmed live)"
      : ar
        ? "لا إشارة في الصفحة المنشورة إلى اتصال بسيرفر (دليل كود فقط)"
        : "No server request detected in published HTML (code evidence only)";
    const evidence = ar
      ? `فحص HTML المنشور: تخزين المتصفح ${usesLocalStorage ? "موجود" : "غير موجود"}، واتصال بسيرفر ${usesFetch ? "موجود" : "غير موجود"}. هذه النتيجة دليل كود فقط وليست فحصاً حياً للحفظ.`
      : `Published HTML check: browser storage ${usesLocalStorage ? "present" : "absent"}, server call ${usesFetch ? "present" : "absent"}. Code evidence only, not a live persistence test.`;
    const fix = usesFetch
      ? [
          ar
            ? "أكد الحفظ حياً: أدخل بيانات اختبار وأعد التحميل ثم جربها من جهاز آخر."
            : "Verify persistence live: enter test data, reload, and check from another device.",
        ]
      : ar
        ? [
            "ابن طبقة حفظ حقيقية على السيرفر أو في قاعدة بيانات قبل أي تجميل",
            "أدخل بيانات اختبار وأعد التحميل وتأكد أنها بقيت",
            "جرب البيانات من جهاز آخر",
          ]
        : [
            "Implement real server/database persistence before UI polish",
            "Enter test data, reload, and confirm it remains",
            "Verify data syncs on a second device",
          ];
    push(
      {
        id: "persistence",
        pillar: "persistence",
        title,
        severity: usesFetch ? "pass" : "high",
        kind: "code",
        evidence,
        fix,
        prompt: buildFixPrompt(locale, url, title, evidence, fix),
      },
      ok
    );
  }

  // 7. Identity basics — code evidence
  if (html) {
    const hasTitle = /<title>[^<]{2,}<\/title>/i.test(html);
    const title = hasTitle
      ? ar
        ? "عنوان الصفحة (title) موجود"
        : "Page <title> tag is present"
      : ar
        ? "عنوان الصفحة (title) مفقود"
        : "Page <title> tag is missing";
    const evidence = ar
      ? `فحص HTML المنشور: وسم title ${hasTitle ? "موجود" : "مفقود"}. ثبات الألوان والخطوط يحتاج مراجعة بصرية ولا يدّعيه هذا الفحص.`
      : `Published HTML check: <title> tag ${hasTitle ? "present" : "missing"}. Visual consistency requires manual or browser inspection.`;
    const fix = hasTitle
      ? [ar ? "لا إجراء مطلوب." : "No action needed."]
      : ar
        ? ["أضف وسماً واضحاً title باسم التطبيق", "أعد الفحص الحي وتأكد من ظهوره"]
        : ["Add a clear <title> tag with the app name", "Re-run the audit to confirm"];
    push(
      {
        id: "identity",
        pillar: "identity",
        title,
        severity: hasTitle ? "pass" : "low",
        kind: "code",
        evidence,
        fix,
        prompt: buildFixPrompt(locale, url, title, evidence, fix),
      },
      hasTitle
    );
  }

  // 8. Mobile / RTL-LTR & i18n — honestly not measurable from server
  {
    const title = ar
      ? "لم يُفحص من السيرفر — يحتاج فحصاً في المتصفح على 390px (RTL/LTR & i18n)"
      : "Not measurable from server — needs real browser check at 390px (RTL/LTR & i18n)";
    const evidence = ar
      ? "فحص العرض على 390 بكسل والاتجاه (RTL للعربية / LTR للإنجليزية أو تبديل اللغات) لا يمكن قياسهما من السيرفر. استخدم لوحة الفحص الذاتي لقياس هذه الصفحة، وافحص التطبيق المستهدف في متصفح حقيقي."
      : "390px mobile layout, touch targets, and RTL/LTR direction & i18n switching cannot be measured from an HTTP fetch. Run a real browser check (or use the Self-Audit tab for VeriVibe itself).";
    const fix = ar
      ? [
          "افتح التطبيق في متصفح على عرض 390 بكسل",
          "قارن عرض المحتوى بعرض الشاشة وسجل أي تمرير أفقي، وتأكد من صحة dir/lang لكل لغة",
          "قس أزرار اللمس وتأكد أنها لا تقل عن 36 بكسل",
        ]
      : [
          "Open the app in a browser at 390px viewport width",
          "Compare scrollWidth vs clientWidth to eliminate horizontal overflow and verify dir/lang per locale",
          "Verify touch targets are at least 36px tall",
        ];
    push(
      {
        id: "mobile",
        pillar: "mobile",
        title,
        severity: "low",
        kind: "code",
        evidence,
        fix,
        prompt: buildFixPrompt(locale, url, title, evidence, fix),
      },
      false
    );
  }

  // 9. Maintenance — honestly not checkable from one HTTP fetch
  {
    const title = ar
      ? "لم يُفحص من طلب واحد — يحتاج مراجعة الريبو"
      : "Not verifiable from a single request — needs repo review";
    const evidence = ar
      ? "النسخ الاحتياطي وطريقة التراجع وتشابك الكود لا تظهر من طلب HTTP واحد. هذه النتيجة غير مؤكدة حتى تراجع الريبو."
      : "Backups, rollback paths, and module coupling cannot be verified from a single HTTP fetch. Remains unconfirmed until repo inspection.";
    const fix = ar
      ? [
          "راجع بنية الريبو وطريقة التراجع",
          "تأكد من وجود نسخة احتياطية",
          "أعد الفحص بعد كل إصلاح صغير",
        ]
      : [
          "Inspect repository structure and rollback strategy",
          "Ensure database/code backups are configured",
          "Re-verify after every incremental fix",
        ];
    push(
      {
        id: "maintenance",
        pillar: "maintenance",
        title,
        severity: "low",
        kind: "code",
        evidence,
        fix,
        prompt: buildFixPrompt(locale, url, title, evidence, fix),
      },
      false
    );
  }

  return NextResponse.json({
    ok: true,
    id: `${Date.now()}-live`,
    source: "web",
    target: url,
    checkedAt: startedAt,
    readiness: computeReadiness(passed, total),
    passed,
    total,
    findings,
  });
}
