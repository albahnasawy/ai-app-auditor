<div align="center">
  <img src="./apps/web/public/logo.svg" alt="VeriVibe Logo" width="96" height="96" />
  <h1>VeriVibe — مدقق تطبيقات الذكاء الاصطناعي</h1>
  <p>
    <strong>Independent Cyber-Audit Platform for AI-Generated Apps & Websites</strong><br/>
    Web App (Next.js) &bull; Windows 11 Frameless Desktop App (Tauri v2) &bull; Bilingual (AR RTL / EN LTR)
  </p>
  <p>
    <a href="https://verivibe-ai.vercel.app/"><strong>Live Web App</strong></a> &bull;
    <a href="https://github.com/albahnasawy/ai-app-auditor">Main Repo</a> &bull;
    <a href="https://github.com/albahnasawy/ai-app-auditor-skill">Agent Skill Repo</a> &bull;
    <a href="https://github.com/albahnasawy/ai-app-auditor/releases">Windows Releases (.exe / .msi)</a>
  </p>
</div>

---

## العربية

**VeriVibe** هو مدقق مستقل للتطبيقات والمواقع المولّدة بالذكاء الاصطناعي (لغير المبرمجين والمطورين)، يكشف الفارق بين **«التطبيق الذي يبدو شغالاً»** و**«التطبيق الذي يعمل فعلاً بأمان وحفظ حقيقي»**.

### المميزات الأساسية
- **نسخة ويب حيّة (`apps/web`):** متاحة الآن على **[verivibe-ai.vercel.app](https://verivibe-ai.vercel.app/)** — مبنية بـ Next.js مع فحص حي من السيرفر دون قيود المتصفح (CORS).
- **نسخة سطح مكتب (`apps/desktop`):** مبنية بـ **Tauri v2 + Rust** بنافذة **Windows 11 Frameless** وتأثير زجاجي (**Mica / Acrylic**)، مع فحص مباشر للشبكة ومسح فوري لمجلدات المشاريع المحلية.
- **المحاور الستة للتدقيق:**
  1. التشغيل الحقيقي
  2. الأمان (ترويسات الأمان، `robots.txt`، الأسرار المكشوفة، صفحات الأدمن، وواجهات API دون دخول)
  3. حفظ البيانات (تخزين المتصفح مقابل الحفظ الفعلي على السيرفر)
  4. الهوية والتصميم
  5. الموبايل والعربي RTL (390 بكسل)
  6. الصيانة
- **أدلة صريحة وبرومبتات إصلاح جاهزة:** كل نتيجة موسومة بوضوح كـ **`فحص حي`** أو **`دليل كود`** مع مقياس جاهزية (`Readiness Gauge`)، وسجل فحوصات، وتصدير فوري بصيغ **Markdown / JSON / PDF للطباعة**.
- **ثنائي اللغة وثيم عصري:** عربي (RTL) افتراضياً مع تبديل فوري للإنجليزية (LTR)، ووضع داكن (Cyber-Audit Dark) مع تبديل للوضع الفاتح.

### المستودع المنفصل للـ Agent Skill
للاستخدام داخل وكلاء البرمجة (مثل Claude / Codex / Antigravity) لفحص المشاريع الحقيقية بـ Playwright و`curl` ومراجعة الكود سطر بسطر:
👉 **[albahnasawy/ai-app-auditor-skill](https://github.com/albahnasawy/ai-app-auditor-skill)**

---

## English

**VeriVibe** is a bilingual (Arabic RTL / English LTR) independent auditor for AI-generated apps and websites. It distinguishes between **confirmed live probes** and **code-level evidence**, flags missing security headers, exposed secrets, unauthenticated API endpoints, and browser-only persistence, and generates ready-to-copy fix prompts.

### Monorepo Structure

```text
ai-app-auditor/
├── packages/shared/       # Shared Cyber-Audit theme, i18n (AR/EN), types, gauge, exporters & logo
├── apps/web/              # Next.js 14 web app (server-side live probes + local file scanner)
├── apps/desktop/          # Tauri v2 + React + Rust Windows 11 Frameless (Mica/Acrylic) desktop app
└── .github/workflows/     # CI build checks & automated Windows (.exe / .msi) GitHub Releases
```

### Quick Start

#### 1. Install dependencies
```bash
npm install
```

#### 2. Run or build the Web App (`apps/web`)
```bash
npm run dev:web
# or production build
npm run build:web
```
**Deploying Web to Vercel:** Import `albahnasawy/ai-app-auditor`, set **Root Directory** to `apps/web`, and deploy.

#### 3. Run or build the Desktop App (`apps/desktop`)
Requires Node.js 18+ and Rust (`rustup`):
```bash
npm run tauri:dev
# or build native Windows installer
npm run tauri:build
```
Automated `.exe` (NSIS) and `.msi` installers are also built automatically on Windows runners via `.github/workflows/release-desktop.yml` whenever you push a `v*` tag (e.g. `git tag v1.0.0 && git push origin v1.0.0`).

### Strict Honesty Rules
- Never fabricate results; unrun checks are explicitly marked as unverified.
- Always separate **Live Probe** from **Code Evidence**.
- Never expose or log secrets/tokens in reports — only their location.

### Code Signing & License / التوقيع الرقمي والترخيص
- **License:** [MIT License](./LICENSE)
- **Windows Code Signing & Privacy Policy:** Free code signing provided by [SignPath.io](https://signpath.io/), using a certificate by [SignPath Foundation](https://signpath.org/) — see [SIGNING_POLICY.md](./SIGNING_POLICY.md).
