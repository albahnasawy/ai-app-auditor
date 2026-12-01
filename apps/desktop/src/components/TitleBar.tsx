import React, { useEffect, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { Copy, Languages, Minus, Moon, Square, Sun, X } from "lucide-react";
import { DICTIONARY, VeriVibeLogo, type Locale, type Theme } from "@verivibe/shared";

interface TitleBarProps {
  locale: Locale;
  theme: Theme;
  onToggleLocale: () => void;
  onToggleTheme: () => void;
}

function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export function TitleBar({
  locale,
  theme,
  onToggleLocale,
  onToggleTheme,
}: TitleBarProps) {
  const [maximized, setMaximized] = useState(false);
  const dict = DICTIONARY[locale];

  useEffect(() => {
    if (!isTauriRuntime()) return;
    const win = getCurrentWindow();
    win
      .isMaximized()
      .then(setMaximized)
      .catch(() => {});
  }, []);

  async function handleMinimize() {
    if (!isTauriRuntime()) return;
    await getCurrentWindow().minimize();
  }

  async function handleToggleMaximize() {
    if (!isTauriRuntime()) return;
    const win = getCurrentWindow();
    await win.toggleMaximize();
    setMaximized(await win.isMaximized());
  }

  async function handleClose() {
    if (!isTauriRuntime()) return;
    await getCurrentWindow().close();
  }

  return (
    <header className="vv-titlebar vv-no-print">
      <div className="vv-titlebar-drag" data-tauri-drag-region>
        <VeriVibeLogo size={24} />
        <span className="vv-titlebar-title">
          {dict.brandName} — {dict.brandSubtitle}
        </span>
        <span className="vv-badge vv-badge-brand" style={{ fontSize: 11 }}>
          {dict.desktopBadge}
        </span>
      </div>

      <div className="vv-titlebar-actions">
        <button
          type="button"
          className="vv-btn-ghost"
          style={{ minHeight: 30, padding: "4px 10px", marginInlineEnd: 6 }}
          onClick={onToggleLocale}
          aria-label="Toggle language"
        >
          <Languages size={14} />
          <span>{dict.langSwitch}</span>
        </button>

        <button
          type="button"
          className="vv-btn-ghost"
          style={{ minHeight: 30, padding: "4px 10px", marginInlineEnd: 8 }}
          onClick={onToggleTheme}
          aria-label="Toggle theme"
        >
          {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
        </button>

        <button
          type="button"
          className="vv-win-btn"
          onClick={handleMinimize}
          aria-label="Minimize"
          title="Minimize"
        >
          <Minus size={15} />
        </button>
        <button
          type="button"
          className="vv-win-btn"
          onClick={handleToggleMaximize}
          aria-label={maximized ? "Restore" : "Maximize"}
          title={maximized ? "Restore" : "Maximize"}
        >
          {maximized ? <Copy size={13} /> : <Square size={13} />}
        </button>
        <button
          type="button"
          className="vv-win-btn vv-win-btn-close"
          onClick={handleClose}
          aria-label="Close"
          title="Close"
        >
          <X size={16} />
        </button>
      </div>
    </header>
  );
}
