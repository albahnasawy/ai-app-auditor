<div align="center">
  <img src="./apps/web/public/logo.svg" alt="VeriVibe Pro Logo" width="96" height="96" />
  <h1>VeriVibe Pro — مدقق OWASP والأنظمة الحساسة</h1>
  <p>
    <strong>OWASP-Aligned Cyber-Audit Platform (Web &amp; Windows 11 Desktop) for Standard &amp; High-Stakes Apps</strong><br/>
    Web App (Next.js) &bull; Windows 11 Frameless Desktop App (Tauri v2) &bull; Multi-Language (RTL / LTR &amp; i18n)
  </p>
  <p>
    <a href="https://verivibe-ai.vercel.app/"><strong>Live Web App</strong></a> &bull;
    <a href="https://github.com/albahnasawy/ai-app-auditor">Main Repo</a> &bull;
    <a href="https://github.com/albahnasawy/ai-app-auditor-skill">Agent Skill Repo (Pro)</a> &bull;
    <a href="https://github.com/albahnasawy/ai-app-auditor/releases">Windows Releases (.exe / .msi)</a>
  </p>
</div>

---

## العربية

**VeriVibe Pro** هو مدقق مستقل متوافق مع معايير **OWASP (Web & API Top 10)**، مصمم لفحص التطبيقات والمواقع العادية والحساسة قبل النشر، ويكشف الفارق بين **«التطبيق الذي يبدو شغالاً»** و**«التطبيق الذي يعمل فعلاً بأمان وحفظ حقيقي»**.

> **الشفافية والحدود الهندسية:** يمثل VeriVibe **خط دفاع أول قوياً** قبل النشر. في المشاريع الحساسة (المدفوعات، البيانات المالية أو الحكومية، الصلاحيات المعقدة)، لا يغني الفحص السريع عن وجود اختبارات آلية (`Unit / Integration / E2E`) ولا عن اختبار اختراق ومراجعة امتثال مستقلة.

### المميزات والتحديثات الأمنية
- **نسخة ويب حيّة (`apps/web`):** متاحة على **[verivibe-ai.vercel.app](https://verivibe-ai.vercel.app/)** — محمية بضوابط **OWASP A10 (SSRF Protection)** وحجم استجابة مقيد وترويسات أمان (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `HSTS`, `Permissions-Policy`)، مع فحص حي لـ `Set-Cookie` (`HttpOnly / Secure / SameSite`).
- **نسخة سطح مكتب (`apps/desktop`):** مبنية بـ **Tauri v2 + Rust** بنافذة **Windows 11 Frameless** وتأثير زجاجي (**Mica / Acrylic**)، مع فحص مباشر للشبكة ومسح فوري لمجلدات المشاريع (يشمل الأسرار مع حجب القيم تلقائياً، حقن XSS/`eval`، TLS المعطل، وسياسات SQL RLS المفتوحة).
- **فحص أوسع للكود المحلي:** يغطي الأسرار (AWS, Stripe Live, Private Keys, GitHub, AI keys, `NEXT_PUBLIC_*SECRET*`)، مؤشرات حقن XSS/SQL، إعدادات الأمان، سياسات Supabase RLS، ومؤشرات المدفوعات والـ Webhooks.
- **الموبايل واللغات (`RTL / LTR & i18n — 390px`):** يدعم واجهات العربية (`RTL`) والإنجليزية (`LTR`) والتطبيقات متعددة اللغات.
- **تحميل فوري لأحدث نسخة من المهارة:** زر التحميل في نسخة الويب يوجّه عبر `/api/download-skill` لأحدث نسخة على مستودع المهارة في GitHub، مع تحديث الحزمة المدمجة `verivibe-skill.zip` في الويب وسطح المكتب.

### المستودع المنفصل للـ Agent Skill (VeriVibe Pro)
للتدقيق الكامل سطراً بسطر، وتشغيل أداة `scripts/static_audit.py`، وفحص المشاريع الحساسة (المدفوعات، البيانات المالية/الحكومية، الصلاحيات المعقدة) والاختبارات الآلية:
👉 **[albahnasawy/ai-app-auditor-skill](https://github.com/albahnasawy/ai-app-auditor-skill)**

---

## English

**VeriVibe Pro** is an OWASP-aligned (Web & API Top 10) pre-launch auditing platform (Web + Windows 11 Desktop) built for standard and high-stakes applications.

> **Engineering Honesty:** VeriVibe acts as a strong **first line of defense** before deployment. For regulated/high-stakes systems (payments, financial/government PII, complex RBAC), it complements—rather than replaces—automated `Unit / Integration / E2E` test suites and independent external penetration testing.

### Monorepo Structure

```text
ai-app-auditor/
├── packages/shared/       # Shared Cyber-Audit theme, i18n (AR/EN), OWASP code scanner, gauge & exporters
├── apps/web/              # Next.js 14 web app (SSRF-protected live probes, security headers & live skill download)
├── apps/desktop/          # Tauri v2 + React + Rust Windows 11 Frameless app (redacted native scanner)
├── tests/                 # Automated Node test suite (SSRF, security headers, skill bundle verification)
└── .github/workflows/     # CI tests & builds + automated Windows (.exe / .msi) Releases
```

### Quick Start

```bash
npm install
npm test
npm run dev:web
# or production builds:
npm run build:web
npm run build:desktop
```

**Deploying Web to Vercel:** Import `albahnasawy/ai-app-auditor`, set **Root Directory** to `apps/web`, and deploy.

### Code Signing & License / التوقيع الرقمي والترخيص
- **License:** [MIT License](./LICENSE)
- **Windows Code Signing & Privacy Policy:** Free code signing provided by [SignPath.io](https://signpath.io/), using a certificate by [SignPath Foundation](https://signpath.org/) — see [SIGNING_POLICY.md](./SIGNING_POLICY.md).

### Design & Development / حقوق التصميم والتطوير
- **تصميم وتطوير:** Right Advisor - Ahmed Al-Bahnasawy
- **الهاتف / واتساب:** [+201000823808](https://wa.me/201000823808)
- **الموقع الإلكتروني:** [https://rightadvisorgroup.com/studio](https://rightadvisorgroup.com/studio)
