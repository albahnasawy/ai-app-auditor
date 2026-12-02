import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const ts = require("typescript");

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function loadTsModule(relPath) {
  const fullPath = path.join(ROOT, relPath);
  const src = fs.readFileSync(fullPath, "utf8");
  const transpiled = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
    fileName: fullPath,
  });
  const mod = { exports: {} };
  const fn = new vm.Script(
    `(function(exports, require, module, __filename, __dirname) {\n${transpiled.outputText}\n})`,
    { filename: fullPath }
  ).runInThisContext();
  fn(mod.exports, require, mod, fullPath, path.dirname(fullPath));
  return mod.exports;
}

function listZipEntries(zipPath) {
  const buf = fs.readFileSync(zipPath);
  const entries = [];
  let offset = 0;
  while (offset + 46 <= buf.length) {
    const idx = buf.indexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02]), offset);
    if (idx === -1 || idx + 46 > buf.length) break;
    const nameLen = buf.readUInt16LE(idx + 28);
    const extraLen = buf.readUInt16LE(idx + 30);
    const commentLen = buf.readUInt16LE(idx + 32);
    const nameStart = idx + 46;
    if (nameStart + nameLen <= buf.length) {
      entries.push(buf.subarray(nameStart, nameStart + nameLen).toString("utf8"));
    }
    offset = nameStart + nameLen + extraLen + commentLen;
  }
  return entries;
}

const ssrf = loadTsModule("apps/web/app/api/_lib/ssrf.ts");
const audit = loadTsModule("packages/shared/src/audit.ts");

test("SSRF: isPrivateOrReservedIp blocks loopback, private, metadata, and IPv6 local ranges", () => {
  const blocked = [
    "127.0.0.1",
    "127.10.20.30",
    "10.0.0.5",
    "172.16.0.1",
    "172.31.255.254",
    "192.168.1.1",
    "169.254.169.254",
    "0.0.0.0",
    "100.64.0.1",
    "::1",
    "::",
    "fc00::1",
    "fd12:3456::1",
    "fe80::1",
    "::ffff:127.0.0.1",
    "::ffff:169.254.169.254",
  ];
  for (const ip of blocked) {
    assert.equal(ssrf.isPrivateOrReservedIp(ip), true, `Expected blocked IP: ${ip}`);
  }

  const allowed = ["1.1.1.1", "8.8.8.8", "93.184.216.34", "2606:4700:4700::1111"];
  for (const ip of allowed) {
    assert.equal(ssrf.isPrivateOrReservedIp(ip), false, `Expected public IP allowed: ${ip}`);
  }
});

test("SSRF: assertSafePublicUrl rejects localhost, private IPs, metadata, credentials, and non-HTTP", async () => {
  const badUrls = [
    "http://localhost:3000/api",
    "http://127.0.0.1:8080",
    "http://169.254.169.254/latest/meta-data/",
    "http://metadata.google.internal/computeMetadata/v1/",
    "http://service.internal/health",
    "https://user:pass@example.com/",
    "ftp://example.com/file",
    "file:///etc/passwd",
  ];
  for (const url of badUrls) {
    await assert.rejects(
      () => ssrf.assertSafePublicUrl(url),
      (err) => err && err.name === "SsrfBlockedError",
      `Expected SsrfBlockedError for ${url}`
    );
  }
});

test("Shared OWASP code scanner flags secrets, XSS, TLS misconfig, and permissive SQL RLS", () => {
  const dummyStripe = "sk_" + "live_abcdefghijklmnop1234";
  const report = audit.scanUploadedTexts(
    [
      {
        name: "checkout.ts",
        text: `
          const k = "${dummyStripe}";
          const el = { dangerouslySetInnerHTML: { __html: userHtml } };
          const agent = { rejectUnauthorized: false };
          fetch("/api/pay");
        `,
      },
      {
        name: "schema.sql",
        text: `
          CREATE TABLE payments (id uuid primary key);
          CREATE POLICY "all" ON payments FOR ALL USING (true);
        `,
      },
    ],
    "en",
    "web"
  );

  const byId = Object.fromEntries(report.findings.map((f) => [f.id, f]));
  assert.equal(byId["file-secrets"].severity, "critical");
  assert.equal(byId["file-injection"].severity, "high");
  assert.equal(byId["file-misconfig"].severity, "high");
  assert.equal(byId["file-rls"].severity, "high");
});

test("Bundled verivibe-skill.zip in Web and Desktop contains VeriVibe Pro files", () => {
  const requiredEntries = [
    "ai-app-auditor/SKILL.md",
    "ai-app-auditor/SKILL.en.md",
    "ai-app-auditor/references/owasp-checklist.md",
    "ai-app-auditor/references/sensitive-systems-checklist.md",
    "ai-app-auditor/scripts/static_audit.py",
  ];
  for (const rel of [
    "apps/web/public/downloads/verivibe-skill.zip",
    "apps/desktop/public/downloads/verivibe-skill.zip",
  ]) {
    const full = path.join(ROOT, rel);
    assert.equal(fs.existsSync(full), true, `Missing zip: ${rel}`);
    const entries = listZipEntries(full);
    for (const reqEntry of requiredEntries) {
      assert.equal(entries.includes(reqEntry), true, `${rel} missing entry: ${reqEntry}`);
    }
  }
});

test("Next.js config defines mandatory OWASP security headers", async () => {
  const nextConfig = require(path.join(ROOT, "apps/web/next.config.js"));
  assert.equal(typeof nextConfig.headers, "function");
  const headerRules = await nextConfig.headers();
  assert.ok(Array.isArray(headerRules) && headerRules.length > 0);
  const keys = new Set(headerRules.flatMap((r) => r.headers.map((h) => h.key)));
  for (const expected of [
    "X-Content-Type-Options",
    "X-Frame-Options",
    "Strict-Transport-Security",
    "Referrer-Policy",
  ]) {
    assert.equal(keys.has(expected), true, `Missing security header in next.config.js: ${expected}`);
  }
});

test("isNewerVersion compares semantic release tags accurately", () => {
  assert.equal(audit.isNewerVersion("v1.0.3", "1.0.2"), true);
  assert.equal(audit.isNewerVersion("v1.1.0", "1.0.9"), true);
  assert.equal(audit.isNewerVersion("v2.0.0", "1.9.9"), true);
  assert.equal(audit.isNewerVersion("v1.0.2", "1.0.2"), false);
  assert.equal(audit.isNewerVersion("v1.0.1", "1.0.2"), false);
});
