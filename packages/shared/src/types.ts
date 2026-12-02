export type Locale = "ar" | "en";
export type Theme = "dark" | "light";
export type SensitivityTier = "standard" | "sensitive";

export type PillarId =
  | "operation"
  | "security"
  | "persistence"
  | "identity"
  | "mobile"
  | "maintenance";

export type Severity = "critical" | "high" | "medium" | "low" | "pass";

export type EvidenceKind = "live" | "code";

export interface Finding {
  id: string;
  pillar: PillarId;
  title: string;
  severity: Severity;
  kind: EvidenceKind;
  evidence: string;
  fix: string[];
  prompt: string;
}

export interface Report {
  id: string;
  source: "web" | "desktop";
  target: string;
  checkedAt: string;
  sensitivity?: SensitivityTier;
  readiness: number;
  passed: number;
  total: number;
  findings: Finding[];
}

export interface SelfAudit {
  dir: string;
  width: number;
  contentWidth: number;
  horizontalScroll: boolean;
  smallButtons: number;
  totalButtons: number;
  savedReports: number;
  savedKeys: number;
}

export interface ApiProbeResult {
  ok: boolean;
  url: string;
  method: string;
  status: number;
  ms: number;
  checkedAt: string;
  bodySnippet: string;
  error?: string;
}
