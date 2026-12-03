"use client";

import React, { useEffect, useState } from "react";
import type { Locale, Theme } from "@verivibe/shared";

const MS_STORE_BADGE_SCRIPT = "https://get.microsoft.com/badge/ms-store-badge.bundled.js";
const PRODUCT_ID_RE = /^[A-Za-z0-9]{12}$/;

/**
 * To activate the live Microsoft Store destination once published, set either:
 *   NEXT_PUBLIC_MS_STORE_PRODUCT_ID="9XXXXXXXXXXX"
 * or
 *   NEXT_PUBLIC_MS_STORE_URL="https://apps.microsoft.com/detail/9XXXXXXXXXXX"
 */
const CONFIGURED_STORE_URL = (process.env.NEXT_PUBLIC_MS_STORE_URL || "").trim();
const CONFIGURED_PRODUCT_ID = (process.env.NEXT_PUBLIC_MS_STORE_PRODUCT_ID || "").trim();

declare global {
  namespace JSX {
    interface IntrinsicElements {
      "ms-store-badge": React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement
      > & {
        productid: string;
        productname?: string;
        cid?: string;
        "window-mode"?: "direct" | "full";
        theme?: "dark" | "light" | "auto";
        size?: "large" | "small";
        language?: string;
        animation?: "on" | "off";
      };
    }
  }
}

function resolveStoreTarget(
  productIdEnv: string,
  storeUrlEnv: string
): { productId: string; directUrl: string } {
  let productId = PRODUCT_ID_RE.test(productIdEnv) ? productIdEnv : "";
  const directUrl = storeUrlEnv.startsWith("https://") ? storeUrlEnv : "";

  if (!productId && directUrl) {
    const match = directUrl.match(/(?:\/detail\/|[?&]productid=)([A-Za-z0-9]{12})(?:[/?&#]|$)/i);
    if (match?.[1] && PRODUCT_ID_RE.test(match[1])) {
      productId = match[1];
    }
  }

  return { productId, directUrl };
}

export interface MicrosoftStoreBadgeProps {
  locale: Locale;
  theme: Theme;
  downloading: boolean;
  onFallbackDownload: () => void;
  label: string;
  checkingLabel: string;
}

/**
 * Official Microsoft Store Web Badge.
 * - Uses `<ms-store-badge>` when a 12-character Store Product ID is configured.
 * - Uses an anchor with the official Store SVG when an `https://` Store URL is configured.
 * - Otherwise renders the official Store SVG inside a button that triggers the browser fallback download.
 */
export function MicrosoftStoreBadge({
  locale,
  theme,
  downloading,
  onFallbackDownload,
  label,
  checkingLabel,
}: MicrosoftStoreBadgeProps) {
  const { productId, directUrl } = resolveStoreTarget(
    CONFIGURED_PRODUCT_ID,
    CONFIGURED_STORE_URL
  );

  const badgeLang = locale === "ar" ? "ar" : "en-us";
  // Match Microsoft's contrast rule: light badge (#FDFDFD) on dark background, dark badge (#202020) on light background
  const badgeTheme = theme === "dark" ? "light" : "dark";
  const badgeSrc = `https://get.microsoft.com/images/${encodeURIComponent(
    `${badgeLang} ${badgeTheme}.svg`
  )}`;

  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [badgeSrc]);

  useEffect(() => {
    if (!productId || typeof document === "undefined") return;
    if (
      typeof customElements !== "undefined" &&
      customElements.get("ms-store-badge")
    ) {
      return;
    }
    if (document.querySelector(`script[src="${MS_STORE_BADGE_SCRIPT}"]`)) {
      return;
    }
    const script = document.createElement("script");
    script.type = "module";
    script.src = MS_STORE_BADGE_SCRIPT;
    script.async = true;
    document.head.appendChild(script);
  }, [productId]);

  if (productId) {
    return (
      <span className="vv-ms-store-badge-wrap">
        <ms-store-badge
          productid={productId}
          productname="VeriVibe Pro"
          window-mode="direct"
          theme={badgeTheme}
          size="small"
          language={badgeLang}
          animation="on"
        />
      </span>
    );
  }

  const badgeContent = imgFailed ? (
    <span className="vv-btn-ghost">{downloading ? checkingLabel : label}</span>
  ) : (
    <img
      src={badgeSrc}
      alt={label}
      width={146}
      height={40}
      className="vv-ms-store-img"
      onError={() => setImgFailed(true)}
    />
  );

  if (directUrl) {
    return (
      <a
        href={directUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="vv-ms-store-btn"
        aria-label={label}
        title={label}
      >
        {badgeContent}
      </a>
    );
  }

  return (
    <button
      type="button"
      className="vv-ms-store-btn"
      onClick={onFallbackDownload}
      disabled={downloading}
      aria-busy={downloading}
      aria-label={downloading ? checkingLabel : label}
      title={downloading ? checkingLabel : label}
    >
      {badgeContent}
    </button>
  );
}
