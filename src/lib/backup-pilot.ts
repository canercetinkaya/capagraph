export type TestResult = "untested" | "pass" | "fail";
export interface PilotResult {
  required: boolean;
  microsoft: TestResult;
  incumbent: TestResult;
}
export const EMPTY_PILOT_RESULT: PilotResult = { required: false, microsoft: "untested", incumbent: "untested" };
export type BackupDecision = "pending" | "migrate" | "coexist" | "keep" | "unmet";

export function decideBackupPilot(results: PilotResult[]): BackupDecision {
  const required = results.filter((r) => r.required);
  if (!required.length) return "pending";
  if (required.every((r) => r.microsoft === "pass")) return "migrate";
  if (required.some((r) => r.microsoft === "fail" && r.incumbent === "fail")) return "unmet";
  // Do not recommend a replacement while Microsoft parity is still untested.
  if (required.some((r) => r.microsoft === "untested")) return "pending";
  if (required.some((r) => r.microsoft === "fail" && r.incumbent === "untested")) return "pending";
  // If both products are needed to cover separate mandatory checks, verify the combined design.
  if (required.some((r) => r.incumbent === "fail" && r.microsoft === "pass")) return "coexist";
  if (required.every((r) => r.incumbent === "pass")) return "keep";
  return "pending";
}
