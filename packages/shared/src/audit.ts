import type { Finding, Locale, PillarId, Report } from "./types";

export const PILLAR_IDS: PillarId[] = [
  "operation",
  "security",
  "persistence",
  "identity",
  "mobile",
  "maintenance",
];

export function stripEncodedBlocks(text: string): string {
  return text
    .replace(/data:[^"'`\s]+/g, " ")
    .replace(/[A-Za-z0-9+/=]{80,}/g, " ");
}

export interface SecretPattern {
  id: string;
  arName: string;
  enName: string;
  re: RegExp;
}

export const SECRET_PATTERNS: SecretPattern[] = [
  { id: "aws", arName: "مفتاح AWS", enName: "AWS Access Key", re: /\bAKIA[0-9A-Z]{16}\b/ },
  { id: "stripe_live", arName: "مفتاح Stripe Live", enName: "Stripe Live Secret Key", re: /\b(?:sk|rk)_live_[0-9A-Za-z]{16,}\b/ },
  { id: "private_key", arName: "مفتاح خاص (Private Key)", enName: "Embedded Private Key", re: /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/ },
  {
    id: "public_secret_env",
    arName: "متغير واجهة يحمل اسماً لسر",
    enName: "Client-Exposed Secret Env Var",
    re: /\b(?:NEXT_PUBLIC_|VITE_|REACT_APP_)[A-Z0-9_]*(?:SECRET|SERVICE_ROLE|PRIVATE_KEY|JWT_SECRET)\b/,
  },
  { id: "ghp", arName: "توكن GitHub", enName: "GitHub Token", re: /\bghp_[A-Za-z0-9]{20,}\b/ },
  {
    id: "gh_pat",
    arName: "توكن GitHub دقيق",
    enName: "GitHub Fine-Grained PAT",
    re: /\bgithub_pat_[A-Za-z0-9_]{20,}\b/,
  },
  { id: "slack", arName: "توكن Slack", enName: "Slack Token", re: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/ },
  { id: "openai", arName: "مفتاح نموذج AI", enName: "AI Model Secret Key", re: /\bsk-[A-Za-z0-9]{16,}\b/ },
];

export function buildFixPrompt(
  locale: Locale,
  appLabel: string,
  title: string,
  evidence: string,
  steps: string[]
): string {
  if (locale === "en") {
    return [
      "App",
      appLabel,
      "",
      "Problem",
      title,
      "",
      "Evidence",
      evidence,
      "",
      "Do in order",
      ...steps.map((s, i) => `${i + 1}. ${s}`),
      "",
      "Verify after fix",
      "Re-run the exact same test and record the response status code and time",
      "",
      "Binding rules",
      "- Do not break anything already working",
      "- Ask instead of guessing",
      "- Never hardcode any secret in source code",
      "- Hosting/dashboard steps happen in the dashboard, not in code",
    ].join("\n");
  }

  return [
    "التطبيق",
    appLabel,
    "",
    "المشكلة",
    title,
    "",
    "الدليل",
    evidence,
    "",
    "نفذ بالترتيب",
    ...steps.map((s, i) => `${i + 1}. ${s}`),
    "",
    "تحقق بعد الإصلاح",
    "أعد نفس الاختبار وسجل كود الرد والوقت",
    "",
    "قواعد ملزمة",
    "- لا تغير شيئا شغالا",
    "- اسأل بدل ما تخترع",
    "- لا تضع أي سر في الكود",
    "- خطوات لوحة التحكم تتم من لوحة التحكم وليست كودا",
  ].join("\n");
}

export function computeReadiness(passed: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((passed / total) * 100);
}

export function scanUploadedTexts(
  items: { name: string; text: string }[],
  locale: Locale,
  source: "web" | "desktop" = "web"
): Report {
  const ar = locale === "ar";
  const joined = items.map((i) => i.text).join("\n");
  const cleaned = stripEncodedBlocks(joined);
  const found: string[] = [];
  for (const p of SECRET_PATTERNS) {
    if (p.re.test(cleaned)) {
      found.push(ar ? p.arName : p.enName);
    }
  }
  const usesLocalStorage = /localStorage|sessionStorage|indexedDB/.test(joined);
  const usesFetch = /fetch\(|XMLHttpRequest|axios|supabase|createClient/.test(joined);

  // OWASP A03: XSS / Code / SQL Injection sinks
  const injectionMatches: string[] = [];
  if (/\b(?:dangerouslySetInnerHTML|v-html)\b|\.innerHTML\s*=/.test(joined)) {
    injectionMatches.push("XSS sink (innerHTML / dangerouslySetInnerHTML)");
  }
  if (/\b(?:eval|new\s+Function)\s*\(/.test(joined)) {
    injectionMatches.push("Dynamic code execution (eval / new Function)");
  }
  if (/(?:`|\bf["'])\s*(?:SELECT|INSERT\s+INTO|UPDATE\s+\w+\s+SET|DELETE\s+FROM)\b[^`"\n]*(?:\$\{|\{)[a-zA-Z0-9_.\[\]]+\}/i.test(joined)) {
    injectionMatches.push("Raw SQL string interpolation");
  }

  // OWASP A05: Misconfiguration
  const misconfigMatches: string[] = [];
  if (/rejectUnauthorized\s*:\s*false|verify\s*=\s*False/i.test(joined)) {
    misconfigMatches.push("TLS verification disabled");
  }
  if (/^\s*DEBUG\s*=\s*True\b/m.test(joined)) {
    misconfigMatches.push("DEBUG=True");
  }

  const targetLabel = ar
    ? `ملفات محلية (${items.map((i) => i.name).join("، ")})`
    : `Local files (${items.map((i) => i.name).join(", ")})`;

  const secretsFix =
    found.length === 0
      ? [ar ? "لا إجراء مطلوب." : "No action needed."]
      : ar
        ? [
            "احذف السر من الكود فوراً",
            "دوّر السر من لوحة الخدمة وليس من الكود",
            "انقل القيمة لمتغير بيئة على السيرفر فقط",
            "أعد الفحص وتأكد من اختفاء التطابق",
          ]
        : [
            "Remove the exposed secret from source code immediately",
            "Rotate the key inside the service dashboard",
            "Move the secret to server-only environment variables",
            "Re-scan to confirm zero matches",
          ];

  const persistenceFix = usesFetch
    ? [
        ar
          ? "أكد الحفظ حياً: أدخل بيانات اختبار وأعد التحميل ثم جربها من جهاز آخر."
          : "Verify live persistence: enter test data, reload, and check from another device.",
      ]
    : ar
      ? [
          "ابن طبقة حفظ على السيرفر أو في قاعدة بيانات قبل أي تجميل",
          "أدخل بيانات اختبار وأعد التحميل وتأكد أنها بقيت",
          "جرب البيانات من جهاز آخر",
        ]
      : [
          "Build a real server or database persistence layer",
          "Insert test data, reload the page, and verify it remains",
          "Confirm the data appears from a second device",
        ];

  const secretsTitle =
    found.length === 0
      ? ar
        ? "لا أسرار مكشوفة بأنماط معروفة في الملفات المفحوصة (OWASP A02)"
        : "No exposed secrets matched known patterns (OWASP A02)"
      : ar
        ? `أسرار محتملة مكشوفة (OWASP A02): ${found.join("، ")}`
        : `Potential exposed secrets (OWASP A02): ${found.join(", ")}`;

  const secretsEvidence = ar
    ? `فحص ${items.length} ملف (${joined.length} حرفاً) بأنماط أسرار بحدود كلمة واضحة بعد حذف كتل data: و base64 الطويلة. النتيجة: ${found.length === 0 ? "لا تطابق" : found.join("، ")}`
    : `Scanned ${items.length} file(s) (${joined.length} chars) with word-boundary secret rules after stripping data: URIs and long base64 blocks. Result: ${found.length === 0 ? "no matches" : found.join(", ")}`;

  const persistenceTitle = usesFetch
    ? ar
      ? "الملفات تشير إلى اتصال بسيرفر أو قاعدة بيانات (دليل كود، غير مؤكد حياً)"
      : "Files reference a server or database client (code evidence, unconfirmed live)"
    : ar
      ? "لا إشارة في الملفات إلى اتصال بسيرفر (دليل كود فقط)"
      : "No server or database connection found in scanned files (code evidence only)";

  const persistenceEvidence = ar
    ? `فحص الملفات: تخزين المتصفح ${usesLocalStorage ? "موجود" : "غير موجود"}، واتصال بسيرفر/قاعدة بيانات ${usesFetch ? "موجود" : "غير موجود"}. هذه النتيجة دليل كود فقط.`
    : `File scan: browser storage ${usesLocalStorage ? "present" : "absent"}, server/database call ${usesFetch ? "present" : "absent"}. Code evidence only.`;

  const injectionTitle =
    injectionMatches.length === 0
      ? ar
        ? "لا أنماط حقن XSS أو SQL ظاهرة في الملفات المفحوصة (OWASP A03)"
        : "No obvious XSS or SQL injection sinks detected (OWASP A03)"
      : ar
        ? `مؤشرات حقن محتملة (OWASP A03): ${injectionMatches.join("، ")}`
        : `Potential injection sinks (OWASP A03): ${injectionMatches.join(", ")}`;
  const injectionEvidence = ar
    ? `فحص أنماط الحقن (XSS / eval / SQL interpolation) في ${items.length} ملف. النتيجة: ${injectionMatches.length === 0 ? "سليم مبدئياً" : injectionMatches.join("، ")}`
    : `Scanned ${items.length} file(s) for XSS / eval / raw SQL interpolation sinks. Result: ${injectionMatches.length === 0 ? "no matches" : injectionMatches.join(", ")}`;
  const injectionFix =
    injectionMatches.length === 0
      ? [ar ? "لا إجراء مطلوب." : "No action needed."]
      : ar
        ? [
            "استبدل حقن HTML المباشر بتعقيم صارم (مثل DOMPurify) أو عرض نصي آمن",
            "استخدم Parameterized Queries بدلاً من دمج المتغيرات في SQL",
            "امنع eval و new Function على أي مدخلات مستخدم",
          ]
        : [
            "Replace raw HTML injection with sanitized or plain-text rendering",
            "Use parameterized queries instead of SQL string interpolation",
            "Remove eval / new Function on untrusted input",
          ];

  const misconfigTitle =
    misconfigMatches.length === 0
      ? ar
        ? "لا إعدادات أمان معطلة ظاهرة مثل TLS أو Debug (OWASP A05)"
        : "No disabled TLS or DEBUG=True misconfigurations found (OWASP A05)"
      : ar
        ? `إعدادات خطرة مرصودة (OWASP A05): ${misconfigMatches.join("، ")}`
        : `Security misconfigurations flagged (OWASP A05): ${misconfigMatches.join(", ")}`;
  const misconfigEvidence = ar
    ? `فحص إعدادات TLS و DEBUG في ${items.length} ملف. النتيجة: ${misconfigMatches.length === 0 ? "لا تطابق" : misconfigMatches.join("، ")}`
    : `Checked TLS verification and DEBUG flags across ${items.length} file(s). Result: ${misconfigMatches.length === 0 ? "no matches" : misconfigMatches.join(", ")}`;
  const misconfigFix =
    misconfigMatches.length === 0
      ? [ar ? "لا إجراء مطلوب." : "No action needed."]
      : ar
        ? [
            "أعد تفعيل التحقق من شهادات SSL/TLS في الإنتاج",
            "اضبط DEBUG=False في بيئة الإنتاج",
          ]
        : [
            "Re-enable SSL/TLS certificate verification in production",
            "Ensure DEBUG=False in production environments",
          ];

  const findings: Finding[] = [
    {
      id: "file-secrets",
      pillar: "security",
      title: secretsTitle,
      severity: found.length === 0 ? "pass" : "critical",
      kind: "code",
      evidence: secretsEvidence,
      fix: secretsFix,
      prompt: buildFixPrompt(locale, targetLabel, secretsTitle, secretsEvidence, secretsFix),
    },
    {
      id: "file-injection",
      pillar: "security",
      title: injectionTitle,
      severity: injectionMatches.length === 0 ? "pass" : "high",
      kind: "code",
      evidence: injectionEvidence,
      fix: injectionFix,
      prompt: buildFixPrompt(locale, targetLabel, injectionTitle, injectionEvidence, injectionFix),
    },
    {
      id: "file-misconfig",
      pillar: "security",
      title: misconfigTitle,
      severity: misconfigMatches.length === 0 ? "pass" : "high",
      kind: "code",
      evidence: misconfigEvidence,
      fix: misconfigFix,
      prompt: buildFixPrompt(locale, targetLabel, misconfigTitle, misconfigEvidence, misconfigFix),
    },
    {
      id: "file-persistence",
      pillar: "persistence",
      title: persistenceTitle,
      severity: usesFetch ? "pass" : "high",
      kind: "code",
      evidence: persistenceEvidence,
      fix: persistenceFix,
      prompt: buildFixPrompt(locale, targetLabel, persistenceTitle, persistenceEvidence, persistenceFix),
    },
  ];

  // Optional SQL / Supabase RLS check if SQL files/content exist
  const hasSql = items.some((i) => i.name.toLowerCase().endsWith(".sql")) || /\bCREATE\s+TABLE\b/i.test(joined);
  if (hasSql) {
    const missingRls = /\bCREATE\s+TABLE\b/i.test(joined) && !/\bENABLE\s+ROW\s+LEVEL\s+SECURITY\b/i.test(joined);
    const permissiveRls = /\b(?:USING|WITH\s+CHECK)\s*\(\s*true\s*\)/i.test(joined);
    const rlsOk = !missingRls && !permissiveRls;
    const rlsTitle = rlsOk
      ? ar
        ? "ملفات SQL تفعل RLS ولا تستخدم سياسات مفتوحة (OWASP A01)"
        : "SQL schemas enable RLS without open (true) policies (OWASP A01)"
      : ar
        ? "مشكلة محتملة في سياسات Supabase RLS / SQL (OWASP A01)"
        : "Potential Supabase RLS / SQL access-control gap (OWASP A01)";
    const rlsEvidence = ar
      ? `فحص SQL: جداول بدون ENABLE ROW LEVEL SECURITY=${missingRls ? "نعم" : "لا"}، سياسات USING/WITH CHECK (true)=${permissiveRls ? "نعم" : "لا"}.`
      : `SQL check: CREATE TABLE missing ENABLE ROW LEVEL SECURITY=${missingRls ? "yes" : "no"}, permissive (true) policy=${permissiveRls ? "yes" : "no"}.`;
    const rlsFix = rlsOk
      ? [ar ? "لا إجراء مطلوب." : "No action needed."]
      : ar
        ? [
            "فعّل ENABLE ROW LEVEL SECURITY على كل جدول يحتوي بيانات مستخدمين",
            "استبدل السياسات المفتوحة (true) بشروط ملكية ودور واضحة (auth.uid())",
          ]
        : [
            "Enable ROW LEVEL SECURITY on every user/sensitive table",
            "Replace open (true) policies with strict auth.uid() / role predicates",
          ];
    findings.push({
      id: "file-rls",
      pillar: "security",
      title: rlsTitle,
      severity: rlsOk ? "pass" : "high",
      kind: "code",
      evidence: rlsEvidence,
      fix: rlsFix,
      prompt: buildFixPrompt(locale, targetLabel, rlsTitle, rlsEvidence, rlsFix),
    });
  }

  // Optional Sensitive/Payment heuristics if payment/webhook files are uploaded
  const hasPayOrWebhook = items.some((i) => /(pay|checkout|order|billing|invoice|webhook)/i.test(i.name));
  if (hasPayOrWebhook) {
    const clientAmount = /(?:req\.body|request\.json|body)\s*[\[.]\s*['"]?(?:amount|price|total|discount|role|status)\b/.test(joined);
    const hasWebhookFile = items.some((i) => /webhook/i.test(i.name));
    const missingWebhookSig = hasWebhookFile && !/(signature|hmac|constructevent|svix|verify)/i.test(joined);
    const payOk = !clientAmount && !missingWebhookSig;
    const payTitle = payOk
      ? ar
        ? "ملفات الدفع/الـ Webhook تحتوي إشارات تحقق أساسية (مراجعة حساسة)"
        : "Payment/Webhook files include basic verification signals (Sensitive Review)"
      : ar
        ? "تنبيه نظام حساس (مدفوعات/Webhook): يلزم مراجعة التحقق على السيرفر"
        : "Sensitive system alert (Payments/Webhook): server-side verification review required";
    const payEvidence = ar
      ? `قراءة مبلغ/حالة من body=${clientAmount ? "مرصودة" : "غير مرصودة"}، مؤشر توقيع Webhook=${missingWebhookSig ? "غائب" : "موجود/غير منطبق"}.`
      : `Client-body amount/status read=${clientAmount ? "detected" : "not detected"}, Webhook signature check=${missingWebhookSig ? "missing" : "present/N/A"}.`;
    const payFix = payOk
      ? [ar ? "أكمل المراجعة سطراً بسطر مع اختبارات تكامل للـ Idempotency." : "Complete line-by-line review plus integration tests for idempotency."]
      : ar
        ? [
            "احسب الأسعار والضرائب والخصومات على السيرفر من قاعدة البيانات فقط",
            "تحقق تشفيرياً من توقيع الـ Webhook على Raw Body وأضف مفتاح Idempotency",
          ]
        : [
            "Compute prices, taxes, and totals strictly on the server from DB records",
            "Cryptographically verify webhook signatures on raw body and enforce idempotency keys",
          ];
    findings.push({
      id: "file-sensitive",
      pillar: "security",
      title: payTitle,
      severity: payOk ? "pass" : "high",
      kind: "code",
      evidence: payEvidence,
      fix: payFix,
      prompt: buildFixPrompt(locale, targetLabel, payTitle, payEvidence, payFix),
    });
  }

  const passed = findings.filter((f) => f.severity === "pass").length;
  return {
    id: `${Date.now()}-files`,
    source,
    target: targetLabel,
    checkedAt: new Date().toISOString(),
    readiness: computeReadiness(passed, findings.length),
    passed,
    total: findings.length,
    findings,
  };
}
