import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VeriVibe — مدقق تطبيقات الذكاء الاصطناعي",
  description:
    "مدقق مستقل للتطبيقات والمواقع المولّدة بالذكاء الاصطناعي — فحص حي من السيرفر، كشف الأسرار وحفظ البيانات، وبرومبتات إصلاح جاهزة.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="ar"
      dir="rtl"
      data-theme="dark"
      style={
        {
          "--vv-font-ar": '"IBM Plex Sans Arabic"',
          "--vv-font-en": '"Inter"',
          "--vv-font-mono": '"JetBrains Mono", ui-monospace, monospace',
          "--vv-font-sans": '"IBM Plex Sans Arabic", "Inter", system-ui, sans-serif',
        } as React.CSSProperties
      }
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="vv-shell">{children}</body>
    </html>
  );
}
