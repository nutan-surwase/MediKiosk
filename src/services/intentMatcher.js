// ---------------------------------------------------------------------------
// STEP 3 — Deterministic intent matcher.
//
// Maps patient free text (typed or voice-transcribed, in English, Hindi or
// Marathi) to a complaint/question-bank ID using keyword/alias matching.
// ZERO AI calls. If no confident match is found, callers should fall back
// to showing the common-complaint picker instead of guessing.
// ---------------------------------------------------------------------------

import { getAllComplaints } from "./questionEngine.js";

// Normalize text for matching: lowercase, strip punctuation, collapse
// whitespace. Works across Latin and Devanagari scripts (no case folding
// needed for Devanagari, but trimming/collapsing still helps).
function normalize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[.,!?।]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Attempt to match free text to a known complaint bank.
 * Returns { complaintId, matchedAlias, confidence } or null if no
 * confident match was found.
 *
 * Matching strategy (deterministic, no AI):
 *   1. Exact/substring match against each complaint's aliases array.
 *   2. Longer alias matches win (more specific phrase beats a generic word).
 */
export function matchComplaint(freeText) {
  const input = normalize(freeText);
  if (!input) return null;

  const complaints = getAllComplaints();
  let best = null;

  for (const complaint of complaints) {
    for (const alias of complaint.aliases || []) {
      const normalizedAlias = normalize(alias);
      if (!normalizedAlias) continue;
      if (input.includes(normalizedAlias)) {
        const isBetter =
          !best || normalizedAlias.length > best.matchedAlias.length;
        if (isBetter) {
          best = {
            complaintId: complaint.id,
            matchedAlias: normalizedAlias,
            confidence: normalizedAlias.length >= 6 ? "high" : "medium",
          };
        }
      }
    }
  }

  return best;
}

/**
 * Attempt to match multiple complaints in one free-text entry
 * (Step 18 — multi-symptom support). Returns an array of matches,
 * primary complaint first (longest/most specific alias match).
 * For the first implementation this identifies distinct complaint IDs
 * mentioned in the text; it does not attempt complex multi-disease
 * reasoning.
 */
export function matchAllComplaints(freeText) {
  const input = normalize(freeText);
  if (!input) return [];

  const complaints = getAllComplaints();
  const matchesById = new Map();

  for (const complaint of complaints) {
    for (const alias of complaint.aliases || []) {
      const normalizedAlias = normalize(alias);
      if (!normalizedAlias) continue;
      if (input.includes(normalizedAlias)) {
        const existing = matchesById.get(complaint.id);
        if (!existing || normalizedAlias.length > existing.matchedAlias.length) {
          matchesById.set(complaint.id, {
            complaintId: complaint.id,
            matchedAlias: normalizedAlias,
            confidence: normalizedAlias.length >= 6 ? "high" : "medium",
          });
        }
      }
    }
  }

  return [...matchesById.values()].sort(
    (a, b) => b.matchedAlias.length - a.matchedAlias.length
  );
}
