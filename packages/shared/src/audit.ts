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
  const joined = items.map((i) => i.text).join("\n");
  const cleaned = stripEncodedBlocks(joined);
  const found: string[] = [];
  for (const p of SECRET_PATTERNS) {
    if (p.re.test(cleaned)) {
      found.push(locale === "ar" ? p.arName : p.enName);
    }
  }
  const usesLocalStorage = /localStorage|sessionStorage|indexedDB/.test(joined);
  const usesFetch = /fetch\(|XMLHttpRequest|axios|supabase|createClient/.test(joined);
  const targetLabel =
    locale === "ar"
      ? `ملفات محلية (${items.map((i) => i.name).join("، ")})`
      : `Local files (${items.map((i) => i.name).join(", ")})`;

  const secretsFix =
    found.length === 0
      ? [locale === "ar" ? "لا إجراء مطلوب." : "No action needed."]
      : locale === "ar"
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
        locale === "ar"
          ? "أكد الحفظ حياً: أدخل بيانات اختبار وأعد التحميل ثم جربها من جهاز آخر."
          : "Verify live persistence: enter test data, reload, and check from another device.",
      ]
    : locale === "ar"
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
      ? locale === "ar"
        ? "لا أسرار مكشوفة بأنماط معروفة في الملفات المفحوصة"
        : "No exposed secrets matched known patterns in scanned files"
      : locale === "ar"
        ? `أسرار محتملة مكشوفة: ${found.join("، ")}`
        : `Potential exposed secrets: ${found.join(", ")}`;

  const secretsEvidence =
    locale === "ar"
      ? `فحص ${items.length} ملف (${joined.length} حرفاً) بأنماط أسرار بحدود كلمة واضحة بعد حذف كتل data: و base64 الطويلة. النتيجة: ${found.length === 0 ? "لا تطابق" : found.join("، ")}`
      : `Scanned ${items.length} file(s) (${joined.length} chars) with word-boundary secret rules after stripping data: URIs and long base64 blocks. Result: ${found.length === 0 ? "no matches" : found.join(", ")}`;

  const persistenceTitle = usesFetch
    ? locale === "ar"
      ? "الملفات تشير إلى اتصال بسيرفر أو قاعدة بيانات (دليل كود، غير مؤكد حياً)"
      : "Files reference a server or database client (code evidence, unconfirmed live)"
    : locale === "ar"
      ? "لا إشارة في الملفات إلى اتصال بسيرفر (دليل كود فقط)"
      : "No server or database connection found in scanned files (code evidence only)";

  const persistenceEvidence =
    locale === "ar"
      ? `فحص الملفات: تخزين المتصفح ${usesLocalStorage ? "موجود" : "غير موجود"}، واتصال بسيرفر/قاعدة بيانات ${usesFetch ? "موجود" : "غير موجود"}. هذه النتيجة دليل كود فقط.`
      : `File scan: browser storage ${usesLocalStorage ? "present" : "absent"}, server/database call ${usesFetch ? "present" : "absent"}. Code evidence only.`;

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
