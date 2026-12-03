"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Copy,
  Download,
  FileCode2,
  FileJson,
  FileText,
  Globe,
  History,
  Languages,
  MonitorDown,
  Moon,
  Printer,
  Radar,
  RefreshCw,
  Send,
  ShieldAlert,
  Sparkles,
  Sun,
  Trash2,
  Upload,
} from "lucide-react";
import {
  DICTIONARY,
  PILLAR_IDS,
  ReadinessGauge,
  VeriVibeLogo,
  appendSensitiveFindings,
  downloadTextFile,
  reportToJson,
  reportToMarkdown,
  scanUploadedTexts,
  triggerPrintPdf,
  type ApiProbeResult,
  type Locale,
  type PillarId,
  type Report,
  type SelfAudit,
  type SensitivityTier,
  type Theme,
} from "@verivibe/shared";

const STORAGE_KEY = "verivibe_web_reports_v1";
const PREFS_KEY = "verivibe_web_prefs_v1";
const DISMISSED_RELEASE_KEY = "verivibe_dismissed_release_v1";

interface UpdateReleaseInfo {
  version: string;
  name: string;
  notes: string;
  releaseUrl: string;
  downloadUrl: string;
  hasInstaller: boolean;
}

type TabId = "live" | "api" | "files" | "history" | "self" | "guide" | "limits";

export default function VeriVibeWebPage() {
  const [locale, setLocale] = useState<Locale>("ar");
  const [theme, setTheme] = useState<Theme>("dark");
  const [tab, setTab] = useState<TabId>("live");
  const [sensitivity, setSensitivity] = useState<SensitivityTier>("standard");

  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const [pillarFilter, setPillarFilter] = useState<PillarId | "all">("all");

  const [apiUrl, setApiUrl] = useState("");
  const [apiMethod, setApiMethod] = useState("POST");
  const [apiBody, setApiBody] = useState("{}");
  const [apiLoading, setApiLoading] = useState(false);
  const [apiResult, setApiResult] = useState<ApiProbeResult | null>(null);

  const [dragOver, setDragOver] = useState(false);
  const [selfAudit, setSelfAudit] = useState<SelfAudit | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [historyMsg, setHistoryMsg] = useState("");
  const [downloadingWin, setDownloadingWin] = useState(false);
  const [downloadNotice, setDownloadNotice] = useState("");
  const [updateInfo, setUpdateInfo] = useState<UpdateReleaseInfo | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateStatusMsg, setUpdateStatusMsg] = useState("");

  const dict = DICTIONARY[locale];

  // Hydrate saved preferences and reports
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
      // ignore storage restrictions
    }
    checkForUpdates(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Apply dir, lang, theme, and font variables on <html>
  useEffect(() => {
    const html = document.documentElement;
    html.lang = locale;
    html.dir = locale === "ar" ? "rtl" : "ltr";
    html.setAttribute("data-theme", theme);
    html.style.setProperty(
      "--vv-font-sans",
      '"Cairo", system-ui, sans-serif'
    );
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ locale, theme }));
    } catch {
      // ignore
    }
  }, [locale, theme]);

  async function checkForUpdates(silent = false) {
    if (!silent) {
      setCheckingUpdate(true);
      setUpdateStatusMsg("");
    }
    try {
      const res = await fetch("/api/check-update", { cache: "no-store" });
      const data = await res.json();
      if (!data?.ok || !data?.version) {
        if (!silent) setUpdateStatusMsg(dict.updateCheckFailed);
        return;
      }
      let dismissed = "";
      try {
        dismissed = localStorage.getItem(DISMISSED_RELEASE_KEY) || "";
      } catch {
        // ignore
      }
      if (!silent || dismissed !== data.version) {
        setUpdateInfo({
          version: data.version,
          name: data.name || data.version,
          notes: data.notes || "",
          releaseUrl: data.releaseUrl,
          downloadUrl: data.downloadUrl,
          hasInstaller: Boolean(data.hasInstaller),
        });
      }
    } catch {
      if (!silent) setUpdateStatusMsg(dict.updateCheckFailed);
    } finally {
      if (!silent) setCheckingUpdate(false);
    }
  }

  function dismissUpdateBanner() {
    if (updateInfo?.version) {
      try {
        localStorage.setItem(DISMISSED_RELEASE_KEY, updateInfo.version);
      } catch {
        // ignore
      }
    }
    setUpdateInfo(null);
  }

  async function handleDownloadWindows() {
    setDownloadNotice("");
    setDownloadingWin(true);
    try {
      const res = await fetch("/api/download-windows?check=1");
      const data = await res.json();
      if (data?.available) {
        window.location.href = "/api/download-windows";
      } else {
        setDownloadNotice(dict.downloadWindowsUnavailable);
      }
    } catch {
      setDownloadNotice(dict.downloadWindowsUnavailable);
    } finally {
      setDownloadingWin(false);
    }
  }

  function saveReport(r: Report) {
    const next = [r, ...reports].slice(0, 25);
    setReports(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota errors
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

  async function runLiveAudit() {
    setError("");
    const target = url.trim();
    if (!target) {
      setError(dict.liveSection.errorEmptyUrl);
      return;
    }
    setLoading(true);
    setPillarFilter("all");
    try {
      const res = await fetch("/api/probe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: target, locale }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || dict.liveSection.errorFailed);
        return;
      }
      const nextReport = appendSensitiveFindings(
        {
          id: data.id,
          source: "web",
          target: data.target,
          checkedAt: data.checkedAt,
          readiness: data.readiness,
          passed: data.passed,
          total: data.total,
          findings: data.findings,
        },
        locale,
        sensitivity
      );
      setReport(nextReport);
      saveReport(nextReport);
    } catch {
      setError(dict.liveSection.errorFailed);
    } finally {
      setLoading(false);
    }
  }

  async function runApiTest() {
    setError("");
    const target = apiUrl.trim();
    if (!target) {
      setError(dict.apiSection.errorEmpty);
      return;
    }
    setApiLoading(true);
    try {
      let parsedBody: unknown = {};
      try {
        parsedBody = apiBody.trim() ? JSON.parse(apiBody) : {};
      } catch {
        parsedBody = apiBody;
      }
      const res = await fetch("/api/probe-api", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: target, method: apiMethod, body: parsedBody, locale }),
      });
      const data = await res.json();
      setApiResult(data);
    } catch {
      setApiResult({
        ok: false,
        url: target,
        method: apiMethod,
        status: 0,
        ms: 0,
        checkedAt: new Date().toISOString(),
        bodySnippet: "",
        error: dict.liveSection.errorFailed,
      });
    } finally {
      setApiLoading(false);
    }
  }

  function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError("");
    setPillarFilter("all");
    const readers = Array.from(files).map(
      (f) =>
        new Promise<{ name: string; text: string }>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve({ name: f.name, text: String(reader.result || "") });
          reader.onerror = () => resolve({ name: f.name, text: "" });
          reader.readAsText(f);
        })
    );
    Promise.all(readers).then((items) => {
      const r = appendSensitiveFindings(
        scanUploadedTexts(items, locale, "web"),
        locale,
        sensitivity
      );
      setReport(r);
      saveReport(r);
    });
  }

  function runSelfAudit() {
    const buttons = Array.from(document.querySelectorAll("button"));
    const small = buttons.filter((b) => {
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
    <div className="vv-shell">
      <header className="vv-topbar">
        <div className="vv-topbar-inner">
          <div className="vv-brand">
            <VeriVibeLogo size={42} />
            <div>
              <h1 className="vv-brand-title">
                <span>{dict.brandName}</span>
                <span className="vv-badge vv-badge-brand">{dict.webBadge}</span>
              </h1>
              <p className="vv-brand-sub">{dict.brandSubtitle}</p>
            </div>
          </div>

          <div className="vv-controls">
            <button
              type="button"
              className="vv-btn-ghost"
              onClick={() => setLocale((l) => (l === "ar" ? "en" : "ar"))}
              aria-label="Toggle language"
            >
              <Languages size={16} />
              <span>{dict.langSwitch}</span>
            </button>
            <button
              type="button"
              className="vv-btn-ghost"
              onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
              <span>{theme === "dark" ? dict.themeLight : dict.themeDark}</span>
            </button>
            <button
              type="button"
              className="vv-btn-ghost"
              onClick={handleDownloadWindows}
              disabled={downloadingWin}
            >
              <MonitorDown size={16} />
              <span>
                {downloadingWin ? dict.downloadWindowsChecking : dict.downloadWindowsLabel}
              </span>
            </button>
            <a
              className="vv-btn-ghost"
              href="/api/download-skill"
            >
              <Sparkles size={15} />
              <span>{dict.skillLinkLabel}</span>
            </a>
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
      </header>

      <main className="vv-container">
        {updateInfo && (
          <div
            className="vv-card vv-no-print"
            style={{
              marginTop: 12,
              marginBottom: 4,
              borderColor: "var(--vv-cyan)",
              background: "rgba(6, 182, 212, 0.08)",
            }}
          >
            <div className="vv-finding-head" style={{ gap: 10 }}>
              <div>
                <strong>
                  {dict.updateAvailableTitle}: {updateInfo.version}
                </strong>
                {updateInfo.notes && (
                  <p className="vv-muted" style={{ margin: "4px 0 0", fontSize: 13 }}>
                    {updateInfo.notes.split("\n")[0]}
                  </p>
                )}
              </div>
              <div className="vv-controls">
                <a
                  className="vv-btn-primary"
                  href={updateInfo.hasInstaller ? updateInfo.downloadUrl : updateInfo.releaseUrl}
                  target={updateInfo.hasInstaller ? undefined : "_blank"}
                  rel={updateInfo.hasInstaller ? undefined : "noopener noreferrer"}
                >
                  <Download size={15} />
                  <span>{dict.updateNowBtn}</span>
                </a>
                <button
                  type="button"
                  className="vv-btn-ghost"
                  style={{ minHeight: 36, padding: "4px 10px" }}
                  onClick={dismissUpdateBanner}
                >
                  ✕
                </button>
              </div>
            </div>
          </div>
        )}
        {updateStatusMsg && (
          <div className="vv-card vv-no-print" style={{ marginTop: 12, marginBottom: 4 }}>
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
        {downloadNotice && (
          <div
            className="vv-card vv-no-print"
            style={{
              marginTop: 12,
              marginBottom: 4,
              borderColor: "var(--vv-medium)",
              background: "var(--vv-medium-bg)",
            }}
          >
            <div className="vv-finding-head">
              <span style={{ fontWeight: 600 }}>{downloadNotice}</span>
              <button
                type="button"
                className="vv-btn-ghost"
                style={{ minHeight: 32, padding: "4px 10px" }}
                onClick={() => setDownloadNotice("")}
              >
                ✕
              </button>
            </div>
          </div>
        )}
        <section className="vv-card vv-no-print">
          <div className="vv-finding-head" style={{ gap: 10 }}>
            <p className="vv-muted" style={{ margin: 0 }}>{dict.brandTagline}</p>
            <div className="vv-controls" style={{ alignItems: "center" }}>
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
              className={tab === "files" ? "vv-tab active" : "vv-tab"}
              onClick={() => setTab("files")}
            >
              <FileCode2 size={16} />
              <span>{dict.tabs.files}</span>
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
                disabled={loading}
              >
                <Radar size={17} />
                <span>{loading ? dict.liveSection.runningBtn : dict.liveSection.runBtn}</span>
              </button>
            </div>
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
                <div>
                  <strong>
                    {apiResult.method} {apiResult.url} → {dict.apiSection.statusLabel}{" "}
                    {apiResult.status} ({apiResult.ms}ms)
                  </strong>
                </div>
                <pre style={{ margin: "8px 0 0", whiteSpace: "pre-wrap" }}>
                  {apiResult.error || apiResult.bodySnippet || "(empty body)"}
                </pre>
              </div>
            )}
          </section>
        )}

        {tab === "files" && (
          <section className="vv-card vv-no-print">
            <h2 className="vv-hero-title">{dict.filesSection.title}</h2>
            <p className="vv-muted">{dict.filesSection.subtitle}</p>
            <div
              className={`vv-dropzone ${dragOver ? "dragover" : ""}`}
              style={{ marginTop: 14 }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                handleFiles(e.dataTransfer.files);
              }}
            >
              <Upload size={26} style={{ color: "var(--vv-cyan)" }} />
              <p style={{ margin: "8px 0 12px", fontWeight: 600 }}>
                {dict.filesSection.dropHint}
              </p>
              <label className="vv-btn-primary" style={{ display: "inline-flex" }}>
                <span>{dict.filesSection.selectFilesBtn}</span>
                <input
                  type="file"
                  multiple
                  style={{ display: "none" }}
                  onChange={(e) => handleFiles(e.target.files)}
                />
              </label>
            </div>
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
                        {new Date(item.checkedAt).toLocaleString(locale === "ar" ? "ar-EG" : "en-US")}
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
                    {selfAudit.horizontalScroll ? dict.selfAuditSection.yes : dict.selfAuditSection.no}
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

        {report && (tab === "live" || tab === "files") && (
          <section className="vv-card">
            <div className="vv-summary-grid">
              <ReadinessGauge value={report.readiness} label={dict.reportSection.readinessTitle} />
              <div>
                <h2 className="vv-hero-title" style={{ overflowWrap: "anywhere" }}>
                  {report.target}
                </h2>
                <p className="vv-muted">
                  {dict.reportSection.readinessSub} •{" "}
                  {new Date(report.checkedAt).toLocaleString(locale === "ar" ? "ar-EG" : "en-US")}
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
            style={{ justifyContent: "center", marginTop: 8, gap: 14 }}
          >
            <span>
              {dict.footer.phoneLabel}{" "}
              <a
                href="https://wa.me/201000823808"
                target="_blank"
                rel="noopener noreferrer"
                dir="ltr"
                style={{ color: "var(--vv-cyan)", fontWeight: 600 }}
              >
                +201000823808
              </a>
            </span>
            <span>
              {dict.footer.websiteLabel}{" "}
              <a
                href="https://rightadvisorgroup.com/studio"
                target="_blank"
                rel="noopener noreferrer"
                dir="ltr"
                style={{ color: "var(--vv-cyan)", fontWeight: 600 }}
              >
                https://rightadvisorgroup.com/studio
              </a>
            </span>
            <span>
              <a
                href="/privacy"
                style={{ color: "var(--vv-cyan)", fontWeight: 600 }}
              >
                {locale === "ar" ? "سياسة الخصوصية" : "Privacy Policy"}
              </a>
            </span>
          </div>
        </footer>
      </main>
    </div>
  );
}
