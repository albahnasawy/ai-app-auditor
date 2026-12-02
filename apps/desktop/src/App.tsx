import React, { useEffect, useMemo, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { open as openDialog } from "@tauri-apps/plugin-dialog";
import { open as openExternal } from "@tauri-apps/plugin-shell";
import {
  BookOpen,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileJson,
  FileText,
  FolderSearch,
  Globe,
  History,
  Printer,
  Radar,
  RefreshCw,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  DICTIONARY,
  PILLAR_IDS,
  ReadinessGauge,
  SECRET_PATTERNS,
  appendSensitiveFindings,
  buildFixPrompt,
  computeReadiness,
  downloadTextFile,
  isNewerVersion,
  reportToJson,
  reportToMarkdown,
  stripEncodedBlocks,
  triggerPrintPdf,
  type ApiProbeResult,
  type Finding,
  type Locale,
  type PillarId,
  type Report,
  type SelfAudit,
  type SensitivityTier,
  type Theme,
} from "@verivibe/shared";
import { TitleBar } from "./components/TitleBar";
import desktopPkg from "../package.json";

const STORAGE_KEY = "verivibe_desktop_reports_v1";
const PREFS_KEY = "verivibe_desktop_prefs_v1";
const CURRENT_VERSION = desktopPkg.version || "1.0.2";
const RELEASES_API_URL =
  "https://api.github.com/repos/albahnasawy/ai-app-auditor/releases/latest";

interface UpdateReleaseInfo {
  version: string;
  notes: string;
  downloadUrl: string;
}

interface RustProbeResult {
  url: string;
  status: number;
  elapsed_ms: number;
  body_len: number;
  headers: Record<string, string>;
  body_snippet: string;
  body_html: string;
}

interface RustApiProbeResult {
  url: string;
  method: string;
  status: number;
  elapsed_ms: number;
  body: string;
}

interface RustCodeFinding {
  file: string;
  line: number;
  rule_id: string;
  rule: string;
  severity: string;
  snippet: string;
}

interface RustFolderScan {
  root: string;
  files_count: number;
  files: string[];
  findings: RustCodeFinding[];
  storage_signals: string[];
}

type TabId = "live" | "api" | "folder" | "history" | "self" | "guide" | "limits";

function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export default function App() {
  const [locale, setLocale] = useState<Locale>("ar");
  const [theme, setTheme] = useState<Theme>("dark");
  const [tab, setTab] = useState<TabId>("live");
  const [sensitivity, setSensitivity] = useState<SensitivityTier>("standard");

  const [url, setUrl] = useState("");
  const [folder, setFolder] = useState("");
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const [pillarFilter, setPillarFilter] = useState<PillarId | "all">("all");
  const [folderScanMeta, setFolderScanMeta] = useState<RustFolderScan | null>(null);

  const [apiUrl, setApiUrl] = useState("");
  const [apiMethod, setApiMethod] = useState("POST");
  const [apiBody, setApiBody] = useState("{}");
  const [apiLoading, setApiLoading] = useState(false);
  const [apiResult, setApiResult] = useState<ApiProbeResult | null>(null);

  const [selfAudit, setSelfAudit] = useState<SelfAudit | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [historyMsg, setHistoryMsg] = useState("");
  const [updateInfo, setUpdateInfo] = useState<UpdateReleaseInfo | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateStatusMsg, setUpdateStatusMsg] = useState("");

  const dict = DICTIONARY[locale];
  const ar = locale === "ar";

  useEffect(() => {
    try {
      const rawPrefs = localStorage.getItem(PREFS_KEY);
      if (rawPrefs) {
        const parsed = JSON.parse(rawPrefs);
        if (parsed.locale === "ar" || parsed.locale === "en") setLocale(parsed.locale);
        if (parsed.theme === "dark" || parsed.theme === "light") setTheme(parsed.theme);
      }
      const rawReports = localStorage.getItem(STORAGE_KEY);
      if (rawReports) setReports(JSON.parse(rawReports));
    } catch {
      // ignore
    }
    checkForUpdates(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    html.lang = locale;
    html.dir = ar ? "rtl" : "ltr";
    html.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ locale, theme }));
    } catch {
      // ignore
    }
  }, [locale, theme, ar]);

  function saveReport(r: Report) {
    const next = [r, ...reports].slice(0, 25);
    setReports(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  function clearHistory() {
    setReports([]);
    setHistoryMsg(dict.historySection.deletedHint);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setTimeout(() => setHistoryMsg(""), 2500);
  }

  async function openLink(href: string) {
    if (isTauriRuntime()) {
      await openExternal(href);
    } else {
      window.open(href, "_blank", "noopener,noreferrer");
    }
  }

  async function checkForUpdates(silent = false) {
    if (!silent) {
      setCheckingUpdate(true);
      setUpdateStatusMsg("");
    }
    try {
      let release: {
        tag_name?: string;
        body?: string;
        html_url?: string;
        assets?: { name: string; browser_download_url: string }[];
      } | null = null;

      if (isTauriRuntime()) {
        const res = await invoke<RustProbeResult>("probe_url", { url: RELEASES_API_URL });
        if (res.status >= 200 && res.status < 300) {
          release = JSON.parse(res.body_html);
        }
      } else {
        const res = await fetch(RELEASES_API_URL, {
          headers: { Accept: "application/vnd.github+json" },
        });
        if (res.ok) {
          release = await res.json();
        }
      }

      if (!release?.tag_name) {
        if (!silent) setUpdateStatusMsg(dict.updateCheckFailed);
        return;
      }

      if (isNewerVersion(release.tag_name, CURRENT_VERSION)) {
        const assets = release.assets || [];
        const picked =
          assets.find((a) => a.name.toLowerCase().endsWith(".exe")) ||
          assets.find((a) => a.name.toLowerCase().endsWith(".msi"));
        setUpdateInfo({
          version: release.tag_name,
          notes: (release.body || "").slice(0, 240),
          downloadUrl:
            picked?.browser_download_url ||
            release.html_url ||
            "https://github.com/albahnasawy/ai-app-auditor/releases/latest",
        });
      } else if (!silent) {
        setUpdateInfo(null);
        setUpdateStatusMsg(`${dict.upToDateMsg} (v${CURRENT_VERSION}) ✓`);
      }
    } catch {
      if (!silent) setUpdateStatusMsg(dict.updateCheckFailed);
    } finally {
      if (!silent) setCheckingUpdate(false);
    }
  }

  async function pickFolder() {
    if (!isTauriRuntime()) {
      setError(
        ar
          ? "اختيار المجلد عبر الحوار يعمل داخل تطبيق سطح المكتب (Tauri). يمكنك كتابة المسار يدوياً."
          : "Native folder picker runs inside the Tauri desktop app."
      );
      return;
    }
    try {
      const selected = await openDialog({ directory: true, multiple: false });
      if (typeof selected === "string") setFolder(selected);
    } catch {
      setError(
        ar
          ? "تعذر فتح نافذة اختيار المجلد. اكتب المسار يدوياً."
          : "Could not open folder picker. Enter the path manually."
      );
    }
  }

  async function runLiveAudit() {
    const raw = url.trim();
    if (!raw) {
      setError(dict.liveSection.errorEmptyUrl);
      return;
    }
    let parsed: URL;
    try {
      parsed = new URL(raw);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") throw new Error("bad");
    } catch {
      setError(dict.liveSection.errorInvalidUrl);
      return;
    }
    if (!isTauriRuntime()) {
      setError(
        ar
          ? "الفحص المباشر من جهازك يعتمد على محرك Rust داخل تطبيق Tauri."
          : "Direct native probing requires the Tauri Rust runtime."
      );
      return;
    }

    const target = parsed.toString();
    const origin = parsed.origin;
    setError("");
    setRunning(true);
    setPillarFilter("all");
    const findings: Finding[] = [];
    let passed = 0;
    let total = 0;

    const push = (f: Finding, ok: boolean) => {
      findings.push(f);
      total += 1;
      if (ok) passed += 1;
    };

    try {
      setProgress(ar ? "أفحص الرابط الحي عبر Rust..." : "Probing live URL via Rust...");
      const main = await invoke<RustProbeResult>("probe_url", { url: target });
      const okReach = main.status >= 200 && main.status < 400;
      const reachTitle = okReach
        ? ar
          ? "الموقع يفتح ويرد بنجاح"
          : "Site is reachable and responds cleanly"
        : ar
          ? "الموقع لا يرد برمز نجاح"
          : "Site did not return a success status code";
      const reachEv = `GET ${target} -> ${main.status} (${main.elapsed_ms}ms)`;
      const reachFix = okReach
        ? [ar ? "لا إجراء مطلوب." : "No action needed."]
        : ar
          ? ["تأكد أن النشر مكتمل والرابط صحيح", "أعد النشر ثم أعد الفحص الحي"]
          : ["Verify deployment succeeded and URL is valid", "Re-run the live audit"];
      push(
        {
          id: "reach",
          pillar: "operation",
          title: reachTitle,
          severity: okReach ? "pass" : "critical",
          kind: "live",
          evidence: reachEv,
          fix: reachFix,
          prompt: buildFixPrompt(locale, target, reachTitle, reachEv, reachFix),
        },
        okReach
      );

      setProgress(ar ? "أفحص ترويسات الأمان..." : "Checking security headers...");
      const missing: string[] = [];
      if (!main.headers["content-security-policy"]) missing.push("Content-Security-Policy");
      if (!main.headers["strict-transport-security"]) missing.push("Strict-Transport-Security");
      if (!main.headers["x-frame-options"]) missing.push("X-Frame-Options");
      if (!main.headers["x-content-type-options"]) missing.push("X-Content-Type-Options");
      const okHeaders = missing.length === 0;
      const hdrTitle = okHeaders
        ? ar
          ? "ترويسات الأمان الأساسية موجودة"
          : "Core security headers are present"
        : ar
          ? `ترويسات أمان ناقصة: ${missing.join("، ")}`
          : `Missing security headers: ${missing.join(", ")}`;
      const hdrEv = `GET ${target} -> ${main.status} (${main.elapsed_ms}ms). Missing: ${
        missing.length === 0 ? "none" : missing.join(", ")
      }`;
      const hdrFix = okHeaders
        ? [ar ? "لا إجراء مطلوب." : "No action needed."]
        : ar
          ? ["أضف ترويسات الأمان الناقصة من إعدادات الاستضافة", "أعد الفحص الحي للتأكد"]
          : ["Add missing security headers in hosting/middleware config", "Re-run the audit"];
      push(
        {
          id: "headers",
          pillar: "security",
          title: hdrTitle,
          severity: okHeaders ? "pass" : "medium",
          kind: "live",
          evidence: hdrEv,
          fix: hdrFix,
          prompt: buildFixPrompt(locale, target, hdrTitle, hdrEv, hdrFix),
        },
        okHeaders
      );

      setProgress(ar ? "أفحص ملف robots.txt..." : "Probing robots.txt...");
      try {
        const robots = await invoke<RustProbeResult>("probe_url", {
          url: `${origin}/robots.txt`,
        });
        const disallowsAdmin = /Disallow:\s*\/admin/i.test(robots.body_html);
        const okRobots = robots.status === 200 && disallowsAdmin;
        const robTitle =
          robots.status === 200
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
        const robEv = `GET ${origin}/robots.txt -> ${robots.status} (${robots.elapsed_ms}ms)`;
        const robFix = okRobots
          ? [ar ? "لا إجراء مطلوب." : "No action needed."]
          : ar
            ? ["أضف robots.txt في جذر الموقع وامنع /admin و /api/", "أعد الفحص الحي"]
            : ["Add robots.txt at root disallowing /admin and /api/", "Re-run live check"];
        push(
          {
            id: "robots",
            pillar: "security",
            title: robTitle,
            severity: okRobots ? "pass" : "low",
            kind: "live",
            evidence: robEv,
            fix: robFix,
            prompt: buildFixPrompt(locale, target, robTitle, robEv, robFix),
          },
          okRobots
        );
      } catch {
        const robTitle = ar ? "تعذر فحص ملف robots.txt" : "Could not probe robots.txt";
        const robEv = `GET ${origin}/robots.txt -> failed`;
        const robFix = [ar ? "تأكد أن الموقع متاح ثم أعد الفحص" : "Ensure site is reachable"];
        push(
          {
            id: "robots",
            pillar: "security",
            title: robTitle,
            severity: "low",
            kind: "live",
            evidence: robEv,
            fix: robFix,
            prompt: buildFixPrompt(locale, target, robTitle, robEv, robFix),
          },
          false
        );
      }

      if (main.body_html) {
        const cleaned = stripEncodedBlocks(main.body_html);
        const matchedSecrets: string[] = [];
        for (const p of SECRET_PATTERNS) {
          if (p.re.test(cleaned)) matchedSecrets.push(ar ? p.arName : p.enName);
        }
        const okSecrets = matchedSecrets.length === 0;
        const secTitle = okSecrets
          ? ar
            ? "لا أسرار مكشوفة بأنماط معروفة في الصفحة المنشورة"
            : "No known secret patterns exposed in published HTML"
          : ar
            ? `أسرار محتملة مكشوفة: ${matchedSecrets.join("، ")}`
            : `Potential exposed secrets: ${matchedSecrets.join(", ")}`;
        const secEv = `HTML scan (${main.body_html.length} chars): ${
          okSecrets ? "no matches" : matchedSecrets.join(", ")
        }`;
        const secFix = okSecrets
          ? [ar ? "لا إجراء مطلوب." : "No action needed."]
          : ar
            ? ["احذف السر من الكود فوراً", "دوّر السر من لوحة الخدمة", "أعد الفحص"]
            : ["Remove exposed secret immediately", "Rotate key in dashboard", "Re-scan"];
        push(
          {
            id: "secrets",
            pillar: "security",
            title: secTitle,
            severity: okSecrets ? "pass" : "critical",
            kind: "code",
            evidence: secEv,
            fix: secFix,
            prompt: buildFixPrompt(locale, target, secTitle, secEv, secFix),
          },
          okSecrets
        );

        const usesLocal = /localStorage|sessionStorage|indexedDB/.test(main.body_html);
        const usesFetch = /fetch\(|XMLHttpRequest|axios|supabase|createClient/.test(main.body_html);
        const persTitle = usesFetch
          ? ar
            ? "الكود المنشور يشير إلى اتصال بسيرفر (دليل كود، غير مؤكد حياً)"
            : "Published HTML references server calls (code evidence, unconfirmed live)"
          : ar
            ? "لا إشارة في الصفحة المنشورة إلى اتصال بسيرفر (دليل كود فقط)"
            : "No server connection found in published HTML (code evidence only)";
        const persEv = `HTML signals: browserStorage=${usesLocal}, serverCall=${usesFetch}`;
        const persFix = usesFetch
          ? [
              ar
                ? "أكد الحفظ حياً بإدخال بيانات اختبار وإعادة التحميل من جهاز آخر"
                : "Verify live persistence with test data + reload + second device",
            ]
          : ar
            ? ["ابن طبقة حفظ على السيرفر أو قاعدة بيانات", "أدخل بيانات اختبار وأعد التحميل"]
            : ["Implement server/database persistence", "Test data survival across reload"];
        push(
          {
            id: "persistence",
            pillar: "persistence",
            title: persTitle,
            severity: usesFetch ? "pass" : "high",
            kind: "code",
            evidence: persEv,
            fix: persFix,
            prompt: buildFixPrompt(locale, target, persTitle, persEv, persFix),
          },
          usesFetch
        );

        const hasTitle = /<title>[^<]{2,}<\/title>/i.test(main.body_html);
        const idTitle = hasTitle
          ? ar
            ? "عنوان الصفحة (title) موجود"
            : "Page <title> tag is present"
          : ar
            ? "عنوان الصفحة (title) مفقود"
            : "Page <title> tag is missing";
        const idEv = `HTML <title>: ${hasTitle ? "present" : "missing"}`;
        const idFix = hasTitle
          ? [ar ? "لا إجراء مطلوب." : "No action needed."]
          : ar
            ? ["أضف وسماً واضحاً title باسم التطبيق"]
            : ["Add a clear <title> tag with the app name"];
        push(
          {
            id: "identity",
            pillar: "identity",
            title: idTitle,
            severity: hasTitle ? "pass" : "low",
            kind: "code",
            evidence: idEv,
            fix: idFix,
            prompt: buildFixPrompt(locale, target, idTitle, idEv, idFix),
          },
          hasTitle
        );
      }

      setProgress(ar ? "أفحص مسار /admin..." : "Probing /admin route...");
      try {
        const adm = await invoke<RustProbeResult>("probe_url", { url: `${origin}/admin` });
        const hasPwd = /type=["']password["']/i.test(adm.body_html);
        const hasLeak =
          /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(adm.body_html) &&
          !/placeholder|example/i.test(adm.body_html.slice(0, 2000));
        const okAdm =
          adm.status === 404 ||
          adm.status === 401 ||
          adm.status === 403 ||
          (adm.status === 200 && hasPwd && !hasLeak);
        const admTitle =
          adm.status === 404 || adm.status === 401 || adm.status === 403
            ? ar
              ? "صفحة الأدمن محمية أو غير مكشوفة علناً"
              : "Admin route is protected or not publicly exposed"
            : adm.status === 200 && hasPwd && !hasLeak
              ? ar
                ? "صفحة الأدمن واجهة دخول فقط بلا بيانات"
                : "Admin page is a login gate without leaked data"
              : ar
                ? `صفحة الأدمن ترجع ${adm.status} وتحتاج مراجعة`
                : `Admin route returned ${adm.status} and needs review`;
        const admEv = `GET ${origin}/admin -> ${adm.status} (${adm.elapsed_ms}ms), passwordField=${hasPwd}, emailLeak=${hasLeak}`;
        const admFix =
          adm.status === 200 && hasLeak
            ? ar
              ? ["اقفل مسار الأدمن على السيرفر قبل إرسال البيانات", "أعد الفحص الحي"]
              : ["Enforce server auth on /admin before returning data", "Re-run audit"]
            : [ar ? "لا إجراء مطلوب إلا إذا ظهرت بيانات دون دخول." : "No action unless data leaks."];
        push(
          {
            id: "admin-page",
            pillar: "security",
            title: admTitle,
            severity: adm.status === 200 && hasLeak ? "high" : "pass",
            kind: "live",
            evidence: admEv,
            fix: admFix,
            prompt: buildFixPrompt(locale, target, admTitle, admEv, admFix),
          },
          okAdm
        );
      } catch {
        // skip silently if unreachable
      }

      const mobTitle = ar
        ? "فحص الموبايل 390px يحتاج متصفحاً حقيقياً"
        : "390px mobile layout check requires a real browser";
      const mobEv = ar
        ? "طلبات HTTP وحدها لا تقيس التمرير الأفقي أو أحجام الأزرار في التطبيق المستهدف."
        : "HTTP probes alone cannot measure viewport overflow or touch button sizes.";
      const mobFix = ar
        ? ["افحص التطبيق في متصفح على عرض 390px وتأكد من غياب التمرير الأفقي"]
        : ["Test the target app at 390px viewport width and eliminate horizontal overflow"];
      push(
        {
          id: "mobile",
          pillar: "mobile",
          title: mobTitle,
          severity: "low",
          kind: "code",
          evidence: mobEv,
          fix: mobFix,
          prompt: buildFixPrompt(locale, target, mobTitle, mobEv, mobFix),
        },
        false
      );

      const nextReport = appendSensitiveFindings(
        {
          id: `${Date.now()}-desktop-live`,
          source: "desktop",
          target,
          checkedAt: new Date().toISOString(),
          readiness: computeReadiness(passed, total),
          passed,
          total,
          findings,
        },
        locale,
        sensitivity
      );
      setReport(nextReport);
      saveReport(nextReport);
      setProgress(ar ? "اكتمل الفحص الحي." : "Live audit completed.");
    } catch (e) {
      setError(`${dict.liveSection.errorFailed} (${String(e)})`);
    } finally {
      setRunning(false);
    }
  }

  async function runApiTest() {
    setError("");
    const target = apiUrl.trim();
    if (!target) {
      setError(dict.apiSection.errorEmpty);
      return;
    }
    if (!isTauriRuntime()) {
      setError(
        ar
          ? "اختبار الـ API بدون CORS يعمل عبر محرك Rust داخل تطبيق Tauri."
          : "CORS-free API probing requires the Tauri Rust runtime."
      );
      return;
    }
    setApiLoading(true);
    try {
      const res = await invoke<RustApiProbeResult>("probe_api", {
        url: target,
        method: apiMethod,
        body: apiMethod === "GET" || apiMethod === "HEAD" ? "" : apiBody,
      });
      setApiResult({
        ok: true,
        url: res.url,
        method: res.method,
        status: res.status,
        ms: res.elapsed_ms,
        checkedAt: new Date().toISOString(),
        bodySnippet: res.body,
      });
    } catch (e) {
      setApiResult({
        ok: false,
        url: target,
        method: apiMethod,
        status: 0,
        ms: 0,
        checkedAt: new Date().toISOString(),
        bodySnippet: "",
        error: String(e),
      });
    } finally {
      setApiLoading(false);
    }
  }

  async function runFolderScan() {
    const root = folder.trim();
    if (!root) {
      setError(
        ar
          ? "اختر مجلد المشروع أو اكتب مساره أولاً."
          : "Select or enter a project folder path first."
      );
      return;
    }
    if (!isTauriRuntime()) {
      setError(
        ar
          ? "مسح المجلد المحلي يعمل داخل تطبيق Tauri."
          : "Local folder scanning requires the Tauri desktop runtime."
      );
      return;
    }
    setError("");
    setRunning(true);
    setPillarFilter("all");
    setProgress(ar ? "أمسح ملفات المشروع محلياً..." : "Scanning local project files...");
    try {
      const result = await invoke<RustFolderScan>("scan_project_folder", { root });
      setFolderScanMeta(result);

      const findings: Finding[] = result.findings.map((c, idx) => {
        const title = ar ? `${c.rule} في ${c.file}` : `${c.rule} in ${c.file}`;
        const evidence = `${c.file}:${c.line} -> ${c.snippet}`;
        const fix = ar
          ? [
              "احذف السر من الكود نهائياً",
              "دوّر السر من لوحة الخدمة",
              "انقل السر لمتغير بيئة على السيرفر فقط",
              "أعد فحص المجلد وتأكد من اختفاء التطابق",
            ]
          : [
              "Remove the secret from code immediately",
              "Rotate the credential inside the service dashboard",
              "Move it to server-only environment variables",
              "Re-scan the folder to confirm zero matches",
            ];
        return {
          id: `folder-secret-${idx}`,
          pillar: "security",
          title,
          severity: c.severity === "critical" ? "critical" : "high",
          kind: "code",
          evidence,
          fix,
          prompt: buildFixPrompt(locale, result.root, title, evidence, fix),
        };
      });

      if (findings.length === 0) {
        const okTitle = ar
          ? `لا أسرار مكشوفة بأنماط معروفة في ${result.files_count} ملف`
          : `No exposed secrets matched in ${result.files_count} scanned files`;
        const okEv = `Folder ${result.root}: ${result.files_count} files scanned`;
        const okFix = [ar ? "لا إجراء مطلوب." : "No action needed."];
        findings.push({
          id: "folder-secrets-ok",
          pillar: "security",
          title: okTitle,
          severity: "pass",
          kind: "code",
          evidence: okEv,
          fix: okFix,
          prompt: buildFixPrompt(locale, result.root, okTitle, okEv, okFix),
        });
      }

      const hasBrowserStorage = result.storage_signals.includes("browser_storage");
      const hasServerCalls =
        result.storage_signals.includes("network_fetch") ||
        result.storage_signals.includes("cloud_db");

      const persOk = hasServerCalls;
      const persTitle = hasServerCalls
        ? ar
          ? "الكود يتضمن اتصالاً بسيرفر أو قاعدة بيانات (دليل كود)"
          : "Code references server or cloud database calls (code evidence)"
        : hasBrowserStorage
          ? ar
            ? "الكود يعتمد على تخزين المتصفح دون اتصال واضح بسيرفر"
            : "Code uses browser storage with no clear server persistence"
          : ar
            ? "لا يوجد اتصال واضح بسيرفر أو قاعدة بيانات في الملفات المقروءة"
            : "No server or database calls found in scanned files";
      const persEv = `Signals: ${result.storage_signals.join(", ")}`;
      const persFix = hasServerCalls
        ? [
            ar
              ? "أكد الحفظ حياً بتجربة مستخدم وإعادة تحميل وجهاز ثانٍ"
              : "Confirm persistence live with test data + reload + second device",
          ]
        : ar
          ? ["ابن طبقة حفظ على السيرفر أو قاعدة بيانات", "أعد الاختبار بعد إعادة التحميل"]
          : ["Add real server/database persistence", "Verify data remains after reload"];

      findings.push({
        id: "folder-persistence",
        pillar: "persistence",
        title: persTitle,
        severity: persOk ? "pass" : "high",
        kind: "code",
        evidence: persEv,
        fix: persFix,
        prompt: buildFixPrompt(locale, result.root, persTitle, persEv, persFix),
      });

      const passed = findings.filter((f) => f.severity === "pass").length;
      const nextReport = appendSensitiveFindings(
        {
          id: `${Date.now()}-folder`,
          source: "desktop",
          target: result.root,
          checkedAt: new Date().toISOString(),
          readiness: computeReadiness(passed, findings.length),
          passed,
          total: findings.length,
          findings,
        },
        locale,
        sensitivity
      );
      setReport(nextReport);
      saveReport(nextReport);
      setProgress(
        ar
          ? `اكتمل فحص المجلد: ${result.files_count} ملف.`
          : `Folder scan finished: ${result.files_count} files.`
      );
    } catch (e) {
      setError(String(e));
    } finally {
      setRunning(false);
    }
  }

  function runSelfAudit() {
    const buttons = Array.from(document.querySelectorAll("button"));
    const small = buttons.filter((b) => {
      if (b.classList.contains("vv-win-btn")) return false;
      const rect = b.getBoundingClientRect();
      return rect.height > 0 && rect.height < 36;
    }).length;
    setSelfAudit({
      dir: document.documentElement.dir || "unset",
      width: window.innerWidth,
      contentWidth: document.documentElement.scrollWidth,
      horizontalScroll: document.documentElement.scrollWidth > window.innerWidth,
      smallButtons: small,
      totalButtons: buttons.length,
      savedReports: reports.length,
      savedKeys: (() => {
        try {
          return Object.keys(localStorage).length;
        } catch {
          return 0;
        }
      })(),
    });
  }

  async function copyText(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setCopiedId(`${id}-err`);
      setTimeout(() => setCopiedId(null), 2000);
    }
  }

  const criticalAndHigh = useMemo(
    () =>
      report
        ? report.findings.filter((f) => f.severity === "critical" || f.severity === "high")
        : [],
    [report]
  );

  const visibleFindings = useMemo(() => {
    if (!report) return [];
    if (pillarFilter === "all") return report.findings;
    return report.findings.filter((f) => f.pillar === pillarFilter);
  }, [report, pillarFilter]);

  return (
    <div className="vv-desktop-shell">
      <TitleBar
        locale={locale}
        theme={theme}
        onToggleLocale={() => setLocale((l) => (l === "ar" ? "en" : "ar"))}
        onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
      />

      <div className="vv-desktop-scroll">
        <main className="vv-container">
          {updateInfo && (
            <div
              className="vv-card vv-no-print"
              style={{
                marginBottom: 10,
                borderColor: "var(--vv-cyan)",
                background: "rgba(6, 182, 212, 0.08)",
              }}
            >
              <div className="vv-finding-head" style={{ gap: 10 }}>
                <div>
                  <strong>
                    {dict.updateAvailableTitle}: v{CURRENT_VERSION} → {updateInfo.version}
                  </strong>
                  {updateInfo.notes && (
                    <p className="vv-muted" style={{ margin: "4px 0 0", fontSize: 13 }}>
                      {updateInfo.notes.split("\n")[0]}
                    </p>
                  )}
                </div>
                <div className="vv-controls">
                  <button
                    type="button"
                    className="vv-btn-primary"
                    onClick={() => openLink(updateInfo.downloadUrl)}
                  >
                    <Download size={15} />
                    <span>{dict.updateNowBtn}</span>
                  </button>
                  <button
                    type="button"
                    className="vv-btn-ghost"
                    style={{ minHeight: 36, padding: "4px 10px" }}
                    onClick={() => setUpdateInfo(null)}
                  >
                    ✕
                  </button>
                </div>
              </div>
            </div>
          )}
          {updateStatusMsg && (
            <div className="vv-card vv-no-print" style={{ marginBottom: 10 }}>
              <div className="vv-finding-head">
                <span>{updateStatusMsg}</span>
                <button
                  type="button"
                  className="vv-btn-ghost"
                  style={{ minHeight: 36, padding: "4px 10px" }}
                  onClick={() => setUpdateStatusMsg("")}
                >
                  ✕
                </button>
              </div>
            </div>
          )}
          <section className="vv-card vv-no-print">
            <div className="vv-finding-head" style={{ gap: 10 }}>
              <p className="vv-muted" style={{ maxWidth: 680, margin: 0 }}>
                {dict.brandTagline}
              </p>
              <div className="vv-controls">
                <a
                  className="vv-btn-ghost"
                  href="/downloads/verivibe-skill.zip"
                  download="verivibe-skill.zip"
                >
                  <Sparkles size={15} />
                  <span>{dict.skillLinkLabel}</span>
                </a>
                <button
                  type="button"
                  className="vv-btn-ghost"
                  onClick={() => openLink("https://github.com/albahnasawy/ai-app-auditor-skill")}
                >
                  <ExternalLink size={15} />
                  <span>{dict.skillGithubLabel}</span>
                </button>
                <button
                  type="button"
                  className="vv-btn-ghost"
                  onClick={() => checkForUpdates(false)}
                  disabled={checkingUpdate}
                >
                  <RefreshCw size={15} />
                  <span>{checkingUpdate ? dict.checkingUpdatesBtn : dict.checkUpdatesBtn}</span>
                </button>
              </div>
            </div>

            <div className="vv-controls" style={{ marginTop: 12, alignItems: "center" }}>
              <span className="vv-muted" style={{ fontSize: 13 }}>{dict.sensitivityLabel}</span>
              <button
                type="button"
                className={sensitivity === "standard" ? "vv-tab active" : "vv-btn-ghost"}
                onClick={() => setSensitivity("standard")}
              >
                <span>{dict.sensitivityStandard}</span>
              </button>
              <button
                type="button"
                className={sensitivity === "sensitive" ? "vv-tab active" : "vv-btn-ghost"}
                onClick={() => setSensitivity("sensitive")}
              >
                <ShieldAlert size={15} />
                <span>{dict.sensitivityHigh}</span>
              </button>
            </div>

            <div className="vv-tabs-nav" style={{ marginTop: 14 }}>
              <button
                type="button"
                className={tab === "live" ? "vv-tab active" : "vv-tab"}
                onClick={() => setTab("live")}
              >
                <Globe size={16} />
                <span>{dict.tabs.live}</span>
              </button>
              <button
                type="button"
                className={tab === "api" ? "vv-tab active" : "vv-tab"}
                onClick={() => setTab("api")}
              >
                <Send size={16} />
                <span>{dict.tabs.api}</span>
              </button>
              <button
                type="button"
                className={tab === "folder" ? "vv-tab active" : "vv-tab"}
                onClick={() => setTab("folder")}
              >
                <FolderSearch size={16} />
                <span>{dict.tabs.folder}</span>
              </button>
              <button
                type="button"
                className={tab === "history" ? "vv-tab active" : "vv-tab"}
                onClick={() => setTab("history")}
              >
                <History size={16} />
                <span>
                  {dict.tabs.history} ({reports.length})
                </span>
              </button>
              <button
                type="button"
                className={tab === "self" ? "vv-tab active" : "vv-tab"}
                onClick={() => setTab("self")}
              >
                <Radar size={16} />
                <span>{dict.tabs.self}</span>
              </button>
              <button
                type="button"
                className={tab === "guide" ? "vv-tab active" : "vv-tab"}
                onClick={() => setTab("guide")}
              >
                <BookOpen size={16} />
                <span>{dict.tabs.guide}</span>
              </button>
              <button
                type="button"
                className={tab === "limits" ? "vv-tab active" : "vv-tab"}
                onClick={() => setTab("limits")}
              >
                <ShieldAlert size={16} />
                <span>{dict.tabs.limits}</span>
              </button>
            </div>
          </section>

          {tab === "live" && (
            <section className="vv-card vv-no-print">
              <h2 className="vv-hero-title">{dict.liveSection.title}</h2>
              <p className="vv-muted">{dict.liveSection.subtitle}</p>
              <div className="vv-row" style={{ marginTop: 14 }}>
                <div className="vv-grow">
                  <input
                    type="url"
                    className="vv-input vv-ltr-input"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && runLiveAudit()}
                    placeholder={dict.liveSection.urlPlaceholder}
                  />
                </div>
                <button
                  type="button"
                  className="vv-btn-primary"
                  onClick={runLiveAudit}
                  disabled={running}
                >
                  <Radar size={17} />
                  <span>{running ? dict.liveSection.runningBtn : dict.liveSection.runBtn}</span>
                </button>
              </div>
              {progress && <p className="vv-muted" style={{ marginTop: 10 }}>{progress}</p>}
              {error && <div className="vv-alert-error">{error}</div>}
            </section>
          )}

          {tab === "api" && (
            <section className="vv-card vv-no-print">
              <h2 className="vv-hero-title">{dict.apiSection.title}</h2>
              <p className="vv-muted">{dict.apiSection.subtitle}</p>
              <div className="vv-row" style={{ marginTop: 14 }}>
                <div style={{ width: 120 }}>
                  <select
                    className="vv-select vv-ltr-input"
                    value={apiMethod}
                    onChange={(e) => setApiMethod(e.target.value)}
                  >
                    <option value="GET">GET</option>
                    <option value="POST">POST</option>
                    <option value="PUT">PUT</option>
                    <option value="PATCH">PATCH</option>
                    <option value="DELETE">DELETE</option>
                  </select>
                </div>
                <div className="vv-grow">
                  <input
                    type="url"
                    className="vv-input vv-ltr-input"
                    value={apiUrl}
                    onChange={(e) => setApiUrl(e.target.value)}
                    placeholder={dict.apiSection.urlPlaceholder}
                  />
                </div>
                <button
                  type="button"
                  className="vv-btn-primary"
                  onClick={runApiTest}
                  disabled={apiLoading}
                >
                  <Send size={16} />
                  <span>{apiLoading ? dict.apiSection.runningBtn : dict.apiSection.runBtn}</span>
                </button>
              </div>
              {apiMethod !== "GET" && (
                <textarea
                  className="vv-textarea vv-ltr-input"
                  style={{ marginTop: 10, minHeight: 84 }}
                  value={apiBody}
                  onChange={(e) => setApiBody(e.target.value)}
                  placeholder={dict.apiSection.bodyPlaceholder}
                />
              )}
              {error && <div className="vv-alert-error">{error}</div>}
              {apiResult && (
                <div className="vv-evidence-box" style={{ marginTop: 12 }}>
                  <strong>
                    {apiResult.method} {apiResult.url} → {dict.apiSection.statusLabel}{" "}
                    {apiResult.status} ({apiResult.ms}ms)
                  </strong>
                  <pre style={{ margin: "8px 0 0", whiteSpace: "pre-wrap" }}>
                    {apiResult.error || apiResult.bodySnippet || "(empty body)"}
                  </pre>
                </div>
              )}
            </section>
          )}

          {tab === "folder" && (
            <section className="vv-card vv-no-print">
              <h2 className="vv-hero-title">{dict.filesSection.title}</h2>
              <p className="vv-muted">{dict.filesSection.subtitle}</p>
              <div className="vv-row" style={{ marginTop: 14 }}>
                <div className="vv-grow">
                  <input
                    type="text"
                    className="vv-input vv-ltr-input"
                    value={folder}
                    onChange={(e) => setFolder(e.target.value)}
                    placeholder={dict.filesSection.folderPlaceholder}
                  />
                </div>
                <button type="button" className="vv-btn-ghost" onClick={pickFolder}>
                  <FolderSearch size={16} />
                  <span>{dict.filesSection.selectFolderBtn}</span>
                </button>
                <button
                  type="button"
                  className="vv-btn-primary"
                  onClick={runFolderScan}
                  disabled={running}
                >
                  <span>
                    {running ? dict.filesSection.scanningBtn : dict.filesSection.scanFolderBtn}
                  </span>
                </button>
              </div>
              {folderScanMeta && (
                <p className="vv-muted" style={{ marginTop: 10 }}>
                  {dict.filesSection.scannedFilesCount}: <strong>{folderScanMeta.files_count}</strong>
                </p>
              )}
              {error && <div className="vv-alert-error">{error}</div>}
            </section>
          )}

          {tab === "history" && (
            <section className="vv-card vv-no-print">
              <div className="vv-finding-head">
                <div>
                  <h2 className="vv-hero-title">{dict.historySection.title}</h2>
                  <p className="vv-muted">{dict.historySection.subtitle}</p>
                </div>
                {reports.length > 0 && (
                  <button type="button" className="vv-btn-danger" onClick={clearHistory}>
                    <Trash2 size={15} />
                    <span>{dict.historySection.deleteAll}</span>
                  </button>
                )}
              </div>
              {historyMsg && (
                <p style={{ color: "var(--vv-pass)", marginTop: 8 }}>{historyMsg}</p>
              )}
              {reports.length === 0 ? (
                <p className="vv-muted" style={{ marginTop: 14 }}>
                  {dict.historySection.empty}
                </p>
              ) : (
                reports.map((item) => (
                  <div key={item.id} className="vv-finding">
                    <div className="vv-finding-head">
                      <div>
                        <strong style={{ overflowWrap: "anywhere" }}>{item.target}</strong>
                        <div className="vv-muted" style={{ fontSize: 12 }}>
                          {new Date(item.checkedAt).toLocaleString(ar ? "ar-EG" : "en-US")}
                        </div>
                      </div>
                      <div className="vv-controls">
                        <span className="vv-badge vv-badge-pass">{item.readiness}%</span>
                        <button
                          type="button"
                          className="vv-btn-ghost"
                          onClick={() => {
                            setReport(item);
                            setTab("live");
                          }}
                        >
                          {dict.historySection.openReport}
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </section>
          )}

          {tab === "self" && (
            <section className="vv-card vv-no-print">
              <h2 className="vv-hero-title">{dict.selfAuditSection.title}</h2>
              <p className="vv-muted">{dict.selfAuditSection.subtitle}</p>
              <div style={{ marginTop: 14 }}>
                <button type="button" className="vv-btn-primary" onClick={runSelfAudit}>
                  <CheckCircle2 size={17} />
                  <span>{dict.selfAuditSection.runBtn}</span>
                </button>
              </div>
              {selfAudit && (
                <div className="vv-pillar-grid">
                  <div className="vv-pillar-card">
                    <div className="vv-muted">{dict.selfAuditSection.dir}</div>
                    <strong>{selfAudit.dir}</strong>
                  </div>
                  <div className="vv-pillar-card">
                    <div className="vv-muted">{dict.selfAuditSection.viewport}</div>
                    <strong>{selfAudit.width}px</strong>
                  </div>
                  <div className="vv-pillar-card">
                    <div className="vv-muted">{dict.selfAuditSection.contentWidth}</div>
                    <strong>{selfAudit.contentWidth}px</strong>
                  </div>
                  <div className="vv-pillar-card">
                    <div className="vv-muted">{dict.selfAuditSection.horizontalScroll}</div>
                    <strong
                      style={{
                        color: selfAudit.horizontalScroll ? "var(--vv-critical)" : "var(--vv-pass)",
                      }}
                    >
                      {selfAudit.horizontalScroll
                        ? dict.selfAuditSection.yes
                        : dict.selfAuditSection.no}
                    </strong>
                  </div>
                  <div className="vv-pillar-card">
                    <div className="vv-muted">{dict.selfAuditSection.smallButtons}</div>
                    <strong>
                      {selfAudit.smallButtons} / {selfAudit.totalButtons}
                    </strong>
                  </div>
                  <div className="vv-pillar-card">
                    <div className="vv-muted">{dict.selfAuditSection.savedReports}</div>
                    <strong>{selfAudit.savedReports}</strong>
                  </div>
                </div>
              )}
              <p className="vv-muted" style={{ marginTop: 12 }}>
                {dict.selfAuditSection.honestyNote}
              </p>
            </section>
          )}

          {tab === "guide" && (
            <section className="vv-card vv-no-print">
              <h2 className="vv-hero-title">{dict.guideSection.title}</h2>
              <p className="vv-muted">{dict.guideSection.subtitle}</p>
              <div style={{ display: "grid", gap: 12, marginTop: 16 }}>
                {dict.guideSection.steps.map((step, idx) => (
                  <div key={idx} className="vv-pillar-card">
                    <h3 style={{ margin: "0 0 6px", fontSize: 16, fontWeight: 700, color: "var(--vv-cyan)" }}>
                      {step.title}
                    </h3>
                    <p className="vv-muted" style={{ color: "var(--vv-text)", lineHeight: 1.7 }}>
                      {step.desc}
                    </p>
                  </div>
                ))}
              </div>
              <div className="vv-tip-box">
                <span className="vv-tip-label">{dict.guideSection.tipLabel}</span>
                <span>{dict.guideSection.tipText}</span>
              </div>
            </section>
          )}

          {tab === "limits" && (
            <section className="vv-card vv-no-print">
              <h2 className="vv-hero-title">{dict.limitsSection.title}</h2>
              <p className="vv-muted">{dict.limitsSection.subtitle}</p>
              <ul style={{ marginTop: 12, paddingInlineStart: 20 }}>
                {dict.limitsSection.items.map((item, idx) => (
                  <li key={idx} style={{ marginBottom: 8 }}>
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {report && (tab === "live" || tab === "folder") && (
            <section className="vv-card">
              <div className="vv-summary-grid">
                <ReadinessGauge
                  value={report.readiness}
                  label={dict.reportSection.readinessTitle}
                />
                <div>
                  <h2 className="vv-hero-title" style={{ overflowWrap: "anywhere" }}>
                    {report.target}
                  </h2>
                  <p className="vv-muted">
                    {dict.reportSection.readinessSub} •{" "}
                    {new Date(report.checkedAt).toLocaleString(ar ? "ar-EG" : "en-US")}
                  </p>
                  <div className="vv-stats-row">
                    <span className="vv-stat-pill" style={{ color: "var(--vv-pass)" }}>
                      {dict.reportSection.passedLabel}: {report.passed}
                    </span>
                    <span className="vv-stat-pill" style={{ color: "var(--vv-high)" }}>
                      {dict.reportSection.issuesLabel}: {report.total - report.passed}
                    </span>
                    <span className="vv-stat-pill">
                      {dict.reportSection.totalLabel}: {report.total}
                    </span>
                  </div>

                  <div className="vv-controls vv-no-print" style={{ marginTop: 14 }}>
                    <button
                      type="button"
                      className="vv-btn-ghost"
                      onClick={() =>
                        downloadTextFile(
                          `verivibe-report-${Date.now()}.md`,
                          reportToMarkdown(report, locale),
                          "text/markdown;charset=utf-8"
                        )
                      }
                    >
                      <FileText size={15} />
                      <span>{dict.reportSection.exportMd}</span>
                    </button>
                    <button
                      type="button"
                      className="vv-btn-ghost"
                      onClick={() =>
                        downloadTextFile(
                          `verivibe-report-${Date.now()}.json`,
                          reportToJson(report),
                          "application/json;charset=utf-8"
                        )
                      }
                    >
                      <FileJson size={15} />
                      <span>{dict.reportSection.exportJson}</span>
                    </button>
                    <button type="button" className="vv-btn-ghost" onClick={triggerPrintPdf}>
                      <Printer size={15} />
                      <span>{dict.reportSection.exportPdf}</span>
                    </button>
                    {criticalAndHigh.length > 0 && (
                      <button
                        type="button"
                        className="vv-btn-primary"
                        onClick={() => {
                          navigator.clipboard
                            .writeText(criticalAndHigh.map((f) => f.prompt).join("\n\n---\n\n"))
                            .then(() => {
                              setCopiedAll(true);
                              setTimeout(() => setCopiedAll(false), 2000);
                            })
                            .catch(() => setCopiedAll(false));
                        }}
                      >
                        <Download size={15} />
                        <span>
                          {copiedAll
                            ? dict.reportSection.copiedCriticalBtn
                            : dict.reportSection.copyCriticalBtn}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="vv-tabs vv-no-print" style={{ marginTop: 18 }}>
                <button
                  type="button"
                  className={pillarFilter === "all" ? "vv-tab active" : "vv-tab"}
                  onClick={() => setPillarFilter("all")}
                >
                  {dict.reportSection.allPillars} ({report.findings.length})
                </button>
                {PILLAR_IDS.map((pid) => {
                  const count = report.findings.filter((f) => f.pillar === pid).length;
                  return (
                    <button
                      key={pid}
                      type="button"
                      className={pillarFilter === pid ? "vv-tab active" : "vv-tab"}
                      onClick={() => setPillarFilter(pid)}
                    >
                      {dict.pillars[pid].short} ({count})
                    </button>
                  );
                })}
              </div>

              {visibleFindings.length === 0 ? (
                <p className="vv-muted" style={{ marginTop: 14 }}>
                  {dict.reportSection.noFindingsMatch}
                </p>
              ) : (
                visibleFindings.map((f) => (
                  <article key={f.id} className="vv-finding">
                    <div className="vv-finding-head">
                      <h3 className="vv-finding-title">{f.title}</h3>
                      <div className="vv-controls">
                        <span className={`vv-badge vv-badge-${f.severity}`}>
                          {dict.severities[f.severity]}
                        </span>
                        <span className={`vv-badge vv-badge-${f.kind}`}>
                          {dict.kinds[f.kind]}
                        </span>
                        <span className="vv-badge vv-badge-brand">
                          {dict.pillars[f.pillar].short}
                        </span>
                      </div>
                    </div>

                    <div className="vv-evidence-box">
                      <strong>{dict.reportSection.evidenceLabel}:</strong> {f.evidence}
                    </div>

                    <div style={{ marginTop: 10 }}>
                      <strong>{dict.reportSection.fixLabel}:</strong>
                      <ol style={{ margin: "6px 0 0", paddingInlineStart: 20 }}>
                        {f.fix.map((step, i) => (
                          <li key={i}>{step}</li>
                        ))}
                      </ol>
                    </div>

                    {f.severity !== "pass" && (
                      <div style={{ marginTop: 12 }}>
                        <div className="vv-finding-head">
                          <strong style={{ fontSize: 13 }}>{dict.reportSection.promptLabel}</strong>
                          <button
                            type="button"
                            className="vv-btn-ghost vv-no-print"
                            onClick={() => copyText(f.id, f.prompt)}
                          >
                            <Copy size={14} />
                            <span>
                              {copiedId === f.id
                                ? dict.reportSection.copiedBtn
                                : copiedId === `${f.id}-err`
                                  ? dict.reportSection.copyFailedBtn
                                  : dict.reportSection.copyPromptBtn}
                            </span>
                          </button>
                        </div>
                        <pre className="vv-prompt-pre">{f.prompt}</pre>
                      </div>
                    )}
                  </article>
                ))
              )}
            </section>
          )}
          <footer
            className="vv-card vv-no-print"
            style={{ marginTop: 18, textAlign: "center", fontSize: 13 }}
          >
            <div style={{ fontWeight: 700, marginBottom: 6 }}>{dict.footer.creditsTitle}</div>
            <div>
              <strong>{dict.footer.developedBy}</strong>
            </div>
            <div
              className="vv-controls"
              style={{ justifyContent: "center", marginTop: 8, gap: 10 }}
            >
              <button
                type="button"
                className="vv-btn-ghost"
                onClick={() => openLink("https://wa.me/201000823808")}
              >
                <span>{dict.footer.phoneLabel}</span>
                <span dir="ltr" style={{ color: "var(--vv-cyan)", fontWeight: 600 }}>
                  +201000823808
                </span>
              </button>
              <button
                type="button"
                className="vv-btn-ghost"
                onClick={() => openLink("https://rightadvisorgroup.com/studio")}
              >
                <span>{dict.footer.websiteLabel}</span>
                <span dir="ltr" style={{ color: "var(--vv-cyan)", fontWeight: 600 }}>
                  https://rightadvisorgroup.com/studio
                </span>
              </button>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}
