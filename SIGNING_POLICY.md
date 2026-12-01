# VeriVibe Code Signing & Privacy Policy

## Code Signing Policy

Free code signing is provided by [SignPath.io](https://signpath.io/), using a certificate by [SignPath Foundation](https://signpath.org/).

### Team Roles & Access Control
- **Committers and Reviewers:** `albahnasawy`
- **Approvers:** `albahnasawy`

All official Windows installers (`.exe` NSIS and `.msi`) are built reproducibly on GitHub Actions from tagged commits in `https://github.com/albahnasawy/ai-app-auditor`, then submitted for signing without local manual binary tampering.

## Privacy Policy

- **Zero Telemetry:** VeriVibe Desktop and VeriVibe Web do **not** collect, transmit, or sell analytics, usage telemetry, crash dumps, or personal user data.
- **Local-First Storage:** Audit history and language/theme preferences are stored strictly locally on the user's device (`localStorage`) and can be cleared in one click at any time.
- **User-Initiated Audits Only:** Network requests are sent exclusively to the target URL or API endpoint explicitly entered by the user. Local folder scans remain entirely offline on the user's machine.
