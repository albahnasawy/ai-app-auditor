import { DICTIONARY } from "./i18n";
import type { Locale, Report } from "./types";

export function reportToMarkdown(report: Report, locale: Locale): string {
  const dict = DICTIONARY[locale];
  const lines: string[] = [
    `# ${dict.brandName} — ${dict.brandSubtitle}`,
    "",
    `- **${locale === "ar" ? "الهدف" : "Target"}:** ${report.target}`,
    `- **${locale === "ar" ? "التاريخ" : "Checked At"}:** ${report.checkedAt}`,
    `- **${dict.reportSection.readinessTitle}:** ${report.readiness}% (${report.passed}/${report.total})`,
    "",
    `---`,
    "",
  ];

  for (const f of report.findings) {
    const pillarTitle = dict.pillars[f.pillar].title;
    const sevLabel = dict.severities[f.severity];
    const kindLabel = dict.kinds[f.kind];
    lines.push(`## [${sevLabel}] ${f.title}`);
    lines.push(`- **${locale === "ar" ? "المحور" : "Pillar"}:** ${pillarTitle}`);
    lines.push(`- **${locale === "ar" ? "النوع" : "Evidence Type"}:** ${kindLabel}`);
    lines.push(`- **${dict.reportSection.evidenceLabel}:** ${f.evidence}`);
    lines.push(`- **${dict.reportSection.fixLabel}:**`);
    f.fix.forEach((step, idx) => lines.push(`  ${idx + 1}. ${step}`));
    if (f.severity !== "pass") {
      lines.push("");
      lines.push(`**${dict.reportSection.promptLabel}:**`);
      lines.push("```text");
      lines.push(f.prompt);
      lines.push("```");
    }
    lines.push("");
  }

  return lines.join("\n");
}

export function reportToJson(report: Report): string {
  return JSON.stringify(report, null, 2);
}

export function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function triggerPrintPdf() {
  window.print();
}
