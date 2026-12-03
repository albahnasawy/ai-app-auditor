import Link from "next/link";
import type { Metadata } from "next";
import { VeriVibeLogo } from "@verivibe/shared";

export const metadata: Metadata = {
  title: "Privacy Policy — VeriVibe",
  description:
    "Official Privacy Policy for VeriVibe Desktop (Windows 11) and VeriVibe Web.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="vv-shell">
      <main className="vv-container" style={{ maxWidth: 840, paddingTop: 28, paddingBottom: 48 }}>
        <div className="vv-card">
          <div className="vv-finding-head" style={{ marginBottom: 18 }}>
            <div className="vv-brand">
              <VeriVibeLogo size={40} />
              <div>
                <h1 className="vv-brand-title">VeriVibe — Privacy Policy</h1>
                <p className="vv-brand-sub">سياسة الخصوصية لتطبيق VeriVibe (سطح المكتب والويب)</p>
              </div>
            </div>
            <Link href="/" className="vv-btn-ghost">
              Back to VeriVibe / العودة للتطبيق
            </Link>
          </div>

          <section style={{ direction: "ltr", textAlign: "left", marginBottom: 28 }}>
            <h2 className="vv-hero-title">Privacy Policy (English)</h2>
            <p className="vv-muted" style={{ marginBottom: 14 }}>
              Effective Date: December 2026 &bull; Publisher: Ahmed Al-Bahnasawy (Right Advisor)
            </p>

            <h3 style={{ marginTop: 18, marginBottom: 6 }}>1. Zero Personal Data Collection &amp; Zero Telemetry</h3>
            <p>
              <strong>VeriVibe</strong> (both the Windows 11 Desktop application and the Web application) does{" "}
              <strong>not</strong> collect, store, track, or sell personal information, usage analytics,
              advertising identifiers, or crash telemetry.
            </p>

            <h3 style={{ marginTop: 18, marginBottom: 6 }}>2. Local-Only Storage</h3>
            <p>
              Your audit history and UI preferences (language and Dark/Light theme) are stored exclusively on
              your own device in local browser/application storage (<code>localStorage</code>). You can delete
              all saved history at any time with one click inside the app.
            </p>

            <h3 style={{ marginTop: 18, marginBottom: 6 }}>3. User-Initiated Network Probes</h3>
            <p>
              VeriVibe only sends HTTP requests to the specific target URL or API endpoint that you explicitly
              enter and trigger. Local project folder scans in VeriVibe Desktop run 100% offline on your
              device; your source files are never uploaded to external servers.
            </p>

            <h3 style={{ marginTop: 18, marginBottom: 6 }}>4. Secrets &amp; Credentials</h3>
            <p>
              VeriVibe never asks for, stores, or transmits passwords, API keys, or private tokens. If a
              pattern-based scan detects an exposed secret in source code, only the file name and line
              reference are shown in the report.
            </p>

            <h3 style={{ marginTop: 18, marginBottom: 6 }}>5. Contact</h3>
            <p>
              For privacy questions or support regarding VeriVibe, please contact the publisher via{" "}
              <a href="https://github.com/albahnasawy/ai-app-auditor/issues" target="_blank" rel="noreferrer">
                github.com/albahnasawy/ai-app-auditor
              </a>
              .
            </p>
          </section>

          <hr style={{ border: 0, borderTop: "1px solid var(--vv-border)", margin: "24px 0" }} />

          <section style={{ direction: "rtl", textAlign: "right" }}>
            <h2 className="vv-hero-title">سياسة الخصوصية (العربية)</h2>
            <p className="vv-muted" style={{ marginBottom: 14 }}>
              تاريخ السريان: ديسمبر 2026 &bull; الناشر: أحمد البهنساوي (Right Advisor)
            </p>

            <h3 style={{ marginTop: 18, marginBottom: 6 }}>1. عدم جمع أي بيانات شخصية أو تتبّع</h3>
            <p>
              لا يقوم تطبيق <strong>VeriVibe</strong> (سواء نسخة سطح المكتب لنظام Windows 11 أو نسخة الويب)
              بجمع أو تخزين أو مشاركة أو بيع أي بيانات شخصية، أو إحصائيات استخدام، أو معرفات إعلانية.
            </p>

            <h3 style={{ marginTop: 18, marginBottom: 6 }}>2. التخزين المحلي على جهازك فقط</h3>
            <p>
              تُحفظ نتائج الفحوصات السابقة وتفضيلات اللغة والمظهر محلياً على جهازك فقط عبر{" "}
              <code>localStorage</code>، ويمكنك مسح السجل بالكامل في أي وقت بنقرة واحدة من داخل التطبيق.
            </p>

            <h3 style={{ marginTop: 18, marginBottom: 6 }}>3. الفحص بناءً على طلب المستخدم فقط</h3>
            <p>
              لا يرسل التطبيق أي طلبات شبكة إلا إلى الرابط أو واجهة الـ API التي تدخلها وتطلب فحصها بنفسك.
              كما أن فحص مجلدات المشاريع المحلية في نسخة Windows يتم بالكامل على جهازك دون رفع ملفاتك لأي خادم خارجي.
            </p>

            <h3 style={{ marginTop: 18, marginBottom: 6 }}>4. الأسرار ومفاتيح الوصول</h3>
            <p>
              لا يطلب التطبيق ولا يخزّن أي كلمات مرور أو مفاتيح سرية. وعند اكتشاف نمط سر مكشوف في الكود،
              يُعرض موقعه (اسم الملف ورقم السطر) دون إرسال قيمته لأي طرف خارجي.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
