// Adapter boundary for an optional live AI provider. No AI service is
// currently wired up, so every call below returns a deterministic
// "unavailable" response and the caller falls back to structured,
// rule-based output instead. Nothing here fabricates an AI-generated
// result — callers should treat `available: false` as ground truth.
export const AI_MODE = "LOCAL_FALLBACK";

export async function generateSummary(caseData) {
  return { mode: AI_MODE, available: false, summary: caseData.summary, notice: "AI assistance unavailable. Continue with manual review." };
}

export async function optionalGenerateQuestion(question) {
  return { mode: AI_MODE, available: false, question };
}

export async function optionalAnalyzeDocument(document) {
  return { mode: AI_MODE, available: false, document, confidence: "Needs verification" };
}
