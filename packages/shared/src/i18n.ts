import type { EvidenceKind, Locale, PillarId, Severity } from "./types";

export interface Dictionary {
  brandName: string;
  brandSubtitle: string;
  brandTagline: string;
  webBadge: string;
  desktopBadge: string;
  skillLinkLabel: string;
  skillGithubLabel: string;
  sensitivityLabel: string;
  sensitivityStandard: string;
  sensitivityHigh: string;
  downloadWindowsLabel: string;
  downloadWindowsChecking: string;
  downloadWindowsUnavailable: string;
  checkUpdatesBtn: string;
  checkingUpdatesBtn: string;
  updateAvailableTitle: string;
  updateNowBtn: string;
  upToDateMsg: string;
  updateCheckFailed: string;
  githubLinkLabel: string;
  themeDark: string;
  themeLight: string;
  langSwitch: string;
  tabs: {
    live: string;
    api: string;
    files: string;
    folder: string;
    history: string;
    self: string;
    guide: string;
    limits: string;
  };
  liveSection: {
    title: string;
    subtitle: string;
    urlPlaceholder: string;
    runBtn: string;
    runningBtn: string;
    errorInvalidUrl: string;
    errorEmptyUrl: string;
    errorFailed: string;
  };
  apiSection: {
    title: string;
    subtitle: string;
    urlPlaceholder: string;
    bodyPlaceholder: string;
    runBtn: string;
    runningBtn: string;
    errorEmpty: string;
    statusLabel: string;
  };
  filesSection: {
    title: string;
    subtitle: string;
    dropHint: string;
    selectFilesBtn: string;
    selectFolderBtn: string;
    folderPlaceholder: string;
    scanFolderBtn: string;
    scanningBtn: string;
    scannedFilesCount: string;
  };
  reportSection: {
    readinessTitle: string;
    readinessSub: string;
    passedLabel: string;
    issuesLabel: string;
    totalLabel: string;
    allPillars: string;
    evidenceLabel: string;
    fixLabel: string;
    promptLabel: string;
    copyPromptBtn: string;
    copiedBtn: string;
    copyFailedBtn: string;
    copyCriticalBtn: string;
    copiedCriticalBtn: string;
    exportMd: string;
    exportJson: string;
    exportPdf: string;
    noFindingsMatch: string;
  };
  historySection: {
    title: string;
    subtitle: string;
    empty: string;
    openReport: string;
    deleteAll: string;
    deletedHint: string;
  };
  selfAuditSection: {
    title: string;
    subtitle: string;
    runBtn: string;
    dir: string;
    viewport: string;
    contentWidth: string;
    horizontalScroll: string;
    yes: string;
    no: string;
    smallButtons: string;
    savedReports: string;
    honestyNote: string;
  };
  limitsSection: {
    title: string;
    subtitle: string;
    items: string[];
  };
  guideSection: {
    title: string;
    subtitle: string;
    tipLabel: string;
    tipText: string;
    steps: { title: string; desc: string }[];
  };
  pillars: Record<PillarId, { title: string; short: string; desc: string }>;
  severities: Record<Severity, string>;
  kinds: Record<EvidenceKind, string>;
  footer: {
    creditsTitle: string;
    developedBy: string;
    phoneLabel: string;
    websiteLabel: string;
  };
}

export const DICTIONARY: Record<Locale, Dictionary> = {
  ar: {
    brandName: "VeriVibe Pro",
    brandSubtitle: "مدقق OWASP والأنظمة الحساسة قبل النشر",
    brandTagline:
      "مدقق مستقل متوافق مع OWASP (Web & API) يكشف التشغيل الحقيقي والأمان وحفظ البيانات — بأدلة فعلية وبرومبتات إصلاح جاهزة للمشاريع العادية والحساسة.",
    webBadge: "نسخة الويب",
    desktopBadge: "سطح المكتب • Windows 11",
    skillLinkLabel: "تحميل الـ Skill (Pro)",
    skillGithubLabel: "ريبو المهارة (GitHub)",
    sensitivityLabel: "مستوى حساسية المشروع:",
    sensitivityStandard: "قياسي",
    sensitivityHigh: "حساس (مدفوعات • مالي/حكومي • صلاحيات)",
    downloadWindowsLabel: "تحميل نسخة Windows",
    downloadWindowsChecking: "جارٍ تجهيز التحميل...",
    downloadWindowsUnavailable:
      "نسخة Windows قيد التجهيز والنشر حالياً. سيبدأ التحميل المباشر لملف .exe فور توفر الإصدار المعتمد.",
    checkUpdatesBtn: "فحص التحديثات",
    checkingUpdatesBtn: "جارٍ الفحص...",
    updateAvailableTitle: "يتوفر تحديث جديد",
    updateNowBtn: "تحديث الآن",
    upToDateMsg: "أنت تستخدم أحدث إصدار",
    updateCheckFailed: "تعذر التحقق من التحديثات حالياً.",
    githubLinkLabel: "GitHub",
    themeDark: "الوضع الداكن",
    themeLight: "الوضع الفاتح",
    langSwitch: "EN",
    tabs: {
      live: "فحص رابط حي",
      api: "فحص API",
      files: "فحص الملفات",
      folder: "فحص مجلد",
      history: "السجل",
      self: "فحص ذاتي",
      guide: "دليل الاستخدام",
      limits: "نطاق الاستخدام",
    },
    liveSection: {
      title: "الفحص الحي للتطبيق المنشور",
      subtitle:
        "يفحص الرابط من السيرفر/الجهاز دون قيود CORS، ويميز بصراحة بين «فحص حي» و«دليل كود».",
      urlPlaceholder: "https://your-app.vercel.app",
      runBtn: "ابدأ الفحص الحي",
      runningBtn: "جارٍ الفحص الحي...",
      errorInvalidUrl: "الرابط غير صحيح. استخدم رابطاً يبدأ بـ https:// أو http://",
      errorEmptyUrl: "اكتب رابط التطبيق أولاً.",
      errorFailed: "تعذر إتمام الفحص الحي.",
    },
    apiSection: {
      title: "اختبار واجهة برمجية (API) دون تسجيل دخول",
      subtitle:
        "يرسل طلباً حقيقياً بدون توكن أو كوكيز لإثبات هل المسار محمي على السيرفر أم مكشوف.",
      urlPlaceholder: "https://your-app.vercel.app/api/admin/users",
      bodyPlaceholder: "{}",
      runBtn: "أرسل طلباً دون دخول",
      runningBtn: "جارٍ الاتصال...",
      errorEmpty: "اكتب رابط الـ API أولاً.",
      statusLabel: "كود الرد",
    },
    filesSection: {
      title: "فحص ملفات الكود المحلية",
      subtitle:
        "يبحث عن الأسرار المكشوفة وإشارات الحفظ في المتصفح مقابل الاتصال الفعلي بالسيرفر — دون رفع ملفاتك لجهة خارجية.",
      dropHint: "اسحب ملفات المشروع هنا أو اختر ملفات (.js, .ts, .tsx, .sql, .py, .env, .json, .html)",
      selectFilesBtn: "اختر ملفات من جهازك",
      selectFolderBtn: "تصفح مجلد المشروع",
      folderPlaceholder: "C:\\Projects\\my-ai-app",
      scanFolderBtn: "افحص المجلد الآن",
      scanningBtn: "جارٍ مسح المجلد...",
      scannedFilesCount: "عدد الملفات المفحوصة",
    },
    reportSection: {
      readinessTitle: "نسبة الجاهزية المقاسة",
      readinessSub: "محسوبة من الفحوصات المنفذة فعلاً فقط",
      passedLabel: "فحوصات سليمة",
      issuesLabel: "ملاحظات مفتوحة",
      totalLabel: "إجمالي الفحوصات",
      allPillars: "كل المحاور",
      evidenceLabel: "الدليل الفعلي",
      fixLabel: "الإجراء التصحيحي",
      promptLabel: "برومبت الإصلاح الجاهز (انسخه لنموذج البرمجة)",
      copyPromptBtn: "نسخ البرومبت",
      copiedBtn: "تم النسخ ✓",
      copyFailedBtn: "حدد النص وانسخه",
      copyCriticalBtn: "نسخ برومبتات الحرجة والعالية",
      copiedCriticalBtn: "تم نسخ الكل ✓",
      exportMd: "تصدير Markdown",
      exportJson: "تصدير JSON",
      exportPdf: "طباعة / PDF",
      noFindingsMatch: "لا توجد نتائج ضمن هذا المحور.",
    },
    historySection: {
      title: "سجل الفحوصات المحفوظة محلياً",
      subtitle: "محفوظ في متصفحك/جهازك فقط (localStorage) ولا يُرسل لأي طرف خارجي.",
      empty: "لا توجد تقارير محفوظة بعد. شغّل فحصاً ليظهر هنا.",
      openReport: "عرض التقرير",
      deleteAll: "مسح السجل بالكامل",
      deletedHint: "تم مسح السجل.",
    },
    selfAuditSection: {
      title: "لوحة الفحص الذاتي لـ VeriVibe",
      subtitle: "تقيس هذه الواجهة نفسها حياً: الاتجاه، العرض على الشاشة، التمرير الأفقي، وأحجام الأزرار.",
      runBtn: "شغّل الفحص الذاتي الآن",
      dir: "اتجاه الصفحة (dir)",
      viewport: "عرض النافذة",
      contentWidth: "عرض المحتوى الفعلي",
      horizontalScroll: "يوجد تمرير أفقي؟",
      yes: "نعم (يحتاج إصلاح)",
      no: "لا (سليم)",
      smallButtons: "أزرار أصغر من 36px",
      savedReports: "التقارير المحفوظة",
      honestyNote: "هذا المدقق يلتزم بنفس معاييره الصارمة ولا يدّعي نتيجة لم يقسها.",
    },
    limitsSection: {
      title: "نطاق الاستخدام وحدود الفحص",
      subtitle: "الشفافية الكاملة جزء من التدقيق المستقل — إليك حدود الفحص السريع وما يلزم للمشاريع الحساسة:",
      items: [
        "هذه الأداة تمثل خط دفاع أول قوياً قبل النشر؛ في المشاريع الحساسة (المدفوعات، البيانات المالية والحكومية، الصلاحيات المعقدة) لا تغني وحدها عن الاختبارات الآلية (Unit / E2E) ولا عن اختبار الاختراق المستقل.",
        "لا أهاجم خادماً من المتصفح وحده؛ الفحص الحي يتم من السيرفر (مع حماية SSRF) أو عبر محرك Rust في تطبيق سطح المكتب.",
        "لا أشاهد مشاريع GitHub الخاصة ولا أي بيانات خلف تسجيل دخول دون صلاحية صريحة وتوكن في متغير بيئة.",
        "لا أثبت حفظ البيانات فعلياً من رابط خارجي وحده؛ نتائج الكود موسومة كـ «دليل كود» والحفظ الحقيقي يحتاج إدخال بيانات وإعادة تحميل بمتصفح.",
        "تدوير المفاتيح وتوكنات الإدارة لا يُفحص من الخارج، بل يُتحقق منه من لوحة تحكم الاستضافة نفسها.",
        "فحص الملفات السريع يبحث عن أنماط OWASP والأسرار بحدود كلمة واضحة، وليس بديلاً عن مراجعة كود كاملة سطر بسطر عبر الـ Agent Skill.",
      ],
    },
    guideSection: {
      title: "دليل المستخدم — كيف تفحص تطبيقك خطوة بخطوة؟",
      subtitle:
        "مصمم لغير المبرمجين وأصحاب التطبيقات المولّدة بالذكاء الاصطناعي للحصول على تقرير واضح وقابل للتنفيذ في دقائق.",
      tipLabel: "نصيحة ذهبية:",
      tipText:
        "لا تعتمد على شكل الواجهة الجميل فقط؛ أعد الفحص بعد كل إصلاح، وتأكد بنفسك من حفظ بيانات اختبار حقيقية بعد إعادة تحميل الصفحة.",
      steps: [
        {
          title: "1. فحص الرابط الحي للتطبيق المنشور",
          desc: "افتح تبويب «فحص رابط حي»، الصق رابط موقعك أو تطبيقك (مثل https://my-app.vercel.app)، واضغط «ابدأ الفحص الحي». سيفحص التطبيق الاستجابة، وترويسات الأمان، وملف robots.txt، وصفحة /admin، والأسرار المكشوفة، وإشارات الحفظ.",
        },
        {
          title: "2. قراءة مقياس الجاهزية والفرق بين «فحص حي» و«دليل كود»",
          desc: "تظهر لك نسبة الجاهزية من 100% مع شارات واضحة: «فحص حي» يعني أن المدقق اتصل فعلياً بالسيرفر وسجل كود الرد والوقت، أما «دليل كود» فيعني أنه فحص ما ظهر في الكود فقط ويحتاج تأكيداً عملياً داخل التطبيق.",
        },
        {
          title: "3. انسخ «برومبت الإصلاح الجاهز» لنموذج البرمجة",
          desc: "تحت كل مشكلة ستجد إجراءً تصحيحياً مرقماً وبرومبت إصلاح جاهزاً مملوءاً بالدليل الفعلي. اضغط «نسخ البرومبت» (أو «نسخ برومبتات الحرجة والعالية») وأعطه لنفس الأداة أو النموذج الذي بنى تطبيقك، ثم اطلب منه دليل التحقق بعد الإصلاح.",
        },
        {
          title: "4. فحص الـ API بدون دخول وفحص ملفات المشروع",
          desc: "من تبويب «فحص API بدون دخول» اختبر أي رابط واجهة برمجية للتأكد أنه لا يرد بالبيانات دون تسجيل دخول. ومن «فحص ملفات الكود» (في الويب) أو «فحص مجلد مشروع» (في نسخة Windows) افحص ملفاتك محلياً لاكتشاف أي مفاتيح أو كلمات سر مكتوبة في الكود.",
        },
        {
          title: "5. متى تستخدم الويب، أو نسخة Windows، أو الـ Skill للوكلاء؟",
          desc: "نسخة الويب مثالية للفحص السريع من أي جهاز؛ نسخة Windows تفحص مجلدات مشروعك على جهازك مباشرة دون قيود متصفح؛ أما «الـ Skill للوكلاء» فتُضاف لوكيل البرمجة (مثل Antigravity أو Claude Code) ليفحص مشروعك سطر بسطر ويختبر الحفظ في متصفح حقيقي.",
        },
      ],
    },
    pillars: {
      operation: {
        title: "التشغيل الحقيقي",
        short: "التشغيل",
        desc: "هل التطبيق يرد ويعمل فعلاً كمستخدم حقيقي أم واجهة شكلية؟",
      },
      security: {
        title: "الأمان",
        short: "الأمان",
        desc: "حماية الترويسات، الأسرار المكشوفة، صفحات الأدمن، وواجهات الـ API.",
      },
      persistence: {
        title: "حفظ البيانات",
        short: "الحفظ",
        desc: "هل البيانات تُحفظ في قاعدة بيانات حقيقية أم تضيع في المتصفح فقط؟",
      },
      identity: {
        title: "الهوية والتصميم",
        short: "الهوية",
        desc: "ثبات العنوان والهوية والتصميم المميز بعيداً عن القوالب المكررة.",
      },
      mobile: {
        title: "الموبايل واللغات (RTL/LTR)",
        short: "الموبايل RTL/LTR",
        desc: "الملاءمة على شاشة 390px بدون تمرير أفقي، صحة العربية والإنجليزية وi18n، وأزرار لمس >= 36px.",
      },
      maintenance: {
        title: "الصيانة",
        short: "الصيانة",
        desc: "استقرار البنية، وضوح الأخطاء، ووجود نسخ احتياطية وطريقة تراجع.",
      },
    },
    severities: {
      critical: "حرجة",
      high: "عالية",
      medium: "متوسطة",
      low: "منخفضة",
      pass: "سليمة",
    },
    kinds: {
      live: "فحص حي",
      code: "دليل كود",
    },
    footer: {
      creditsTitle: "حقوق التصميم والتطوير",
      developedBy: "تصميم وتطوير: Right Advisor - Ahmed Al-Bahnasawy",
      phoneLabel: "الهاتف / واتساب:",
      websiteLabel: "الموقع الإلكتروني:",
    },
  },
  en: {
    brandName: "VeriVibe Pro",
    brandSubtitle: "OWASP & Sensitive Systems Pre-Launch Auditor",
    brandTagline:
      "Independent OWASP-aligned auditor revealing the gap between shiny UI and real operation, security, and data persistence — with concrete evidence & copyable fix prompts.",
    webBadge: "Web Edition",
    desktopBadge: "Desktop • Windows 11",
    skillLinkLabel: "Download Skill (Pro)",
    skillGithubLabel: "Skill Repo (GitHub)",
    sensitivityLabel: "Project Sensitivity:",
    sensitivityStandard: "Standard",
    sensitivityHigh: "High-Stakes (Payments • PII • RBAC)",
    downloadWindowsLabel: "Download Windows",
    downloadWindowsChecking: "Preparing download...",
    downloadWindowsUnavailable:
      "The Windows installer is currently being built and published. Direct .exe download will begin automatically once ready.",
    checkUpdatesBtn: "Check Updates",
    checkingUpdatesBtn: "Checking...",
    updateAvailableTitle: "New update available",
    updateNowBtn: "Update Now",
    upToDateMsg: "You are on the latest version",
    updateCheckFailed: "Could not check for updates right now.",
    githubLinkLabel: "GitHub",
    themeDark: "Dark Mode",
    themeLight: "Light Mode",
    langSwitch: "عربي",
    tabs: {
      live: "Live Audit",
      api: "API Probe",
      files: "Code Scan",
      folder: "Folder Scan",
      history: "History",
      self: "Self-Audit",
      guide: "User Guide",
      limits: "Usage Scope",
    },
    liveSection: {
      title: "Live Deployed App Audit",
      subtitle:
        "Probes your URL from the server/native runtime without browser CORS restrictions, clearly labeling Live Probe vs Code Evidence.",
      urlPlaceholder: "https://your-app.vercel.app",
      runBtn: "Run Live Audit",
      runningBtn: "Probing live...",
      errorInvalidUrl: "Invalid URL. Use a full URL starting with https:// or http://",
      errorEmptyUrl: "Enter the target app URL first.",
      errorFailed: "Live audit request failed.",
    },
    apiSection: {
      title: "Unauthenticated API Endpoint Probe",
      subtitle:
        "Sends a real HTTP request with zero auth headers or cookies to verify server-side access control.",
      urlPlaceholder: "https://your-app.vercel.app/api/admin/users",
      bodyPlaceholder: "{}",
      runBtn: "Send Unauth Request",
      runningBtn: "Sending request...",
      errorEmpty: "Enter the API endpoint URL first.",
      statusLabel: "Status",
    },
    filesSection: {
      title: "Local Code Scanner",
      subtitle:
        "Scans local source files for exposed secrets and browser-only storage signals — never uploads your code to third parties.",
      dropHint: "Drop project files here or browse (.js, .ts, .tsx, .sql, .py, .env, .json, .html)",
      selectFilesBtn: "Select Local Files",
      selectFolderBtn: "Browse Project Folder",
      folderPlaceholder: "C:\\Projects\\my-ai-app",
      scanFolderBtn: "Scan Folder Now",
      scanningBtn: "Scanning folder...",
      scannedFilesCount: "Files scanned",
    },
    reportSection: {
      readinessTitle: "Measured Readiness Score",
      readinessSub: "Computed strictly from executed checks",
      passedLabel: "Passed",
      issuesLabel: "Open Findings",
      totalLabel: "Total Checks",
      allPillars: "All Pillars",
      evidenceLabel: "Actual Evidence",
      fixLabel: "Corrective Action",
      promptLabel: "Ready-to-Copy Fix Prompt",
      copyPromptBtn: "Copy Prompt",
      copiedBtn: "Copied ✓",
      copyFailedBtn: "Select & copy manually",
      copyCriticalBtn: "Copy Critical & High Prompts",
      copiedCriticalBtn: "All Copied ✓",
      exportMd: "Export Markdown",
      exportJson: "Export JSON",
      exportPdf: "Print / PDF",
      noFindingsMatch: "No findings under this pillar filter.",
    },
    historySection: {
      title: "Locally Saved Audit History",
      subtitle: "Stored only on your device (localStorage) and never shared externally.",
      empty: "No saved reports yet. Run an audit to store it here.",
      openReport: "Open Report",
      deleteAll: "Clear History",
      deletedHint: "History cleared.",
    },
    selfAuditSection: {
      title: "VeriVibe Self-Audit Panel",
      subtitle: "Live DOM checks on this interface itself: direction, viewport width, horizontal overflow, and touch button sizes.",
      runBtn: "Run Self-Audit",
      dir: "Document Direction (dir)",
      viewport: "Viewport Width",
      contentWidth: "Content Scroll Width",
      horizontalScroll: "Horizontal Overflow?",
      yes: "Yes (Needs Fix)",
      no: "No (Clean)",
      smallButtons: "Buttons under 36px",
      savedReports: "Saved Reports",
      honestyNote: "VeriVibe holds itself to the exact same standards and never fabricates unmeasured metrics.",
    },
    limitsSection: {
      title: "Usage Scope & Audit Boundaries",
      subtitle: "Transparency is core to independent auditing — scope limits and high-stakes requirements:",
      items: [
        "VeriVibe serves as a strong first line of defense before release; for sensitive systems (payments, financial/government PII, complex RBAC), it does not replace automated Unit/E2E test suites or independent penetration testing.",
        "I never fake server probes from the browser alone; live checks run server-side (with SSRF protection) or via the Rust desktop engine.",
        "I cannot inspect private GitHub repos or behind-login flows without explicit authorization and an environment token.",
        "External probing alone cannot prove real database persistence; code checks are marked as Code Evidence until verified with test data + reload.",
        "Secret & token rotation can only be confirmed inside your hosting/service dashboard, never externally.",
        "Pattern-based file scanning checks OWASP patterns & secrets and does not replace a full line-by-line review via the Agent Skill.",
      ],
    },
    guideSection: {
      title: "User Guide — How to Audit Your App Step by Step",
      subtitle:
        "Built for non-coders and AI app builders to get an honest, actionable security & readiness report in minutes.",
      tipLabel: "Pro Tip:",
      tipText:
        "Never trust a polished UI alone; re-run the audit after every fix, and manually confirm test records survive a full page reload.",
      steps: [
        {
          title: "1. Run a Live URL Audit on Your Published App",
          desc: "Open the 'Live URL Audit' tab, paste your deployed link (e.g. https://my-app.vercel.app), and click 'Run Live Audit'. VeriVibe checks reachability, security headers, robots.txt, /admin exposure, hardcoded secrets, and persistence signals.",
        },
        {
          title: "2. Understand 'Live Probe' vs 'Code Evidence'",
          desc: "Your Readiness Score (0–100%) comes only from checks actually executed. 'Live Probe' means a real server/native HTTP request confirmed the status code and timing; 'Code Evidence' reflects static HTML/source signals that still need live verification.",
        },
        {
          title: "3. Copy the Ready Fix Prompt to Your AI Builder",
          desc: "Every issue includes numbered corrective steps and a pre-filled Fix Prompt with exact evidence. Click 'Copy Prompt' (or 'Copy Critical & High Prompts'), paste it into the AI tool that built your app, and demand verification evidence after fixing.",
        },
        {
          title: "4. Probe APIs Without Login & Scan Local Code",
          desc: "Use 'Unauth API Probe' to verify backend endpoints do not leak data without authentication. Use 'Code File Scan' (Web) or 'Project Folder Scan' (Windows Desktop) to catch exposed API keys and browser-only storage locally.",
        },
        {
          title: "5. Web vs Windows Desktop vs Agent Skill",
          desc: "Use Web for instant checks from anywhere; download the Windows 11 Desktop app for native folder scanning without browser CORS limits; install the Agent Skill inside coding agents (Antigravity, Claude Code, Codex) for deep line-by-line audits and Playwright browser testing.",
        },
      ],
    },
    pillars: {
      operation: {
        title: "Real Operation",
        short: "Operation",
        desc: "Does the app actually respond and complete user flows beyond a pretty shell?",
      },
      security: {
        title: "Security",
        short: "Security",
        desc: "Security headers, exposed secrets, admin routes, and server-side API auth.",
      },
      persistence: {
        title: "Data Saving",
        short: "Persistence",
        desc: "Is data saved in a real database/server or trapped in localStorage?",
      },
      identity: {
        title: "Identity & Design",
        short: "Identity",
        desc: "Consistent branding, page title, and distinctive UI beyond generic templates.",
      },
      mobile: {
        title: "Mobile & i18n (RTL/LTR)",
        short: "Mobile / i18n",
        desc: "390px responsiveness without horizontal overflow, valid RTL/LTR & i18n, and >= 36px touch targets.",
      },
      maintenance: {
        title: "Maintenance",
        short: "Maintenance",
        desc: "Clean architecture, clear error handling, backups, and rollback paths.",
      },
    },
    severities: {
      critical: "Critical",
      high: "High",
      medium: "Medium",
      low: "Low",
      pass: "Pass",
    },
    kinds: {
      live: "Live Probe",
      code: "Code Evidence",
    },
    footer: {
      creditsTitle: "Design & Development",
      developedBy: "Designed & Developed by: Right Advisor - Ahmed Al-Bahnasawy",
      phoneLabel: "Phone / WhatsApp:",
      websiteLabel: "Website:",
    },
  },
};
