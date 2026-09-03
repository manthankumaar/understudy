import type { RecoveryProposal, ValueType } from "@understudy/domain";
import type { ElementSnapshot, TargetLocator } from "./types";

export interface CandidateScore {
  element: ElementSnapshot;
  score: number;
  signals: Array<{ id: string; label: string; matched: boolean }>;
}

function detectType(raw: string): ValueType | "unknown" {
  const trimmed = raw.trim();
  if (trimmed === "") return "unknown";
  if (/^(true|false|yes|no)$/i.test(trimmed)) return "boolean";
  if (/^[$€£¥₹]/.test(trimmed) || /\d+[.,]\d{2}$/.test(trimmed)) {
    return "currency";
  }
  if (/^-?\d+([.,]\d+)?$/.test(trimmed.replace(/,/g, ""))) return "number";
  return "text";
}

function normalize(value: string | undefined): string {
  return (value ?? "").trim().toLowerCase();
}

/**
 * Score how well a candidate matches the recorded locator.
 * Used for demo recovery and later real DOM matching.
 */
export function scoreCandidate(
  locator: TargetLocator,
  candidate: ElementSnapshot,
): CandidateScore {
  const signals: CandidateScore["signals"] = [];
  let score = 0;

  const nameMatch =
    Boolean(locator.accessibleName) &&
    normalize(candidate.accessibleName) === normalize(locator.accessibleName);
  const labelMatch =
    Boolean(locator.nearbyLabel) &&
    normalize(candidate.nearbyLabel) === normalize(locator.nearbyLabel);

  const locatorName = normalize(locator.accessibleName);
  const candidateName = normalize(candidate.accessibleName);
  const candidateLabel = normalize(candidate.nearbyLabel);
  const partialName =
    Boolean(locatorName) &&
    ((candidateName.includes(locatorName) && locatorName.length >= 3) ||
      (locatorName.includes(candidateName) && candidateName.length >= 3) ||
      (candidateLabel.includes(locatorName) && locatorName.length >= 3));

  const accessibleMatched = nameMatch || partialName;
  signals.push({
    id: "accessible_name",
    label: "Same accessible name",
    matched: accessibleMatched,
  });
  if (accessibleMatched) score += 0.35;

  signals.push({
    id: "nearby_label",
    label: "Same nearby label",
    matched: labelMatch,
  });
  if (labelMatch) score += 0.3;

  const expected = locator.expectedType;
  const detected = detectType(candidate.text);
  const typeMatched =
    !expected ||
    detected === expected ||
    (expected === "number" && detected === "currency") ||
    (expected === "currency" && detected === "number");
  signals.push({
    id: "value_type",
    label: "Same value type",
    matched: typeMatched,
  });
  if (typeMatched) score += 0.2;

  const selectorMatched =
    Boolean(locator.selectorHint) &&
    Boolean(candidate.selectorHint) &&
    normalize(candidate.selectorHint) === normalize(locator.selectorHint);
  signals.push({
    id: "dom_context",
    label: "Similar DOM context",
    matched: selectorMatched || accessibleMatched || labelMatch,
  });
  if (selectorMatched) score += 0.15;
  else if (accessibleMatched || labelMatch) score += 0.05;

  if (candidate.visible === false) {
    score = Math.min(score, 0.2);
  }

  return { element: candidate, score: Math.min(1, score), signals };
}

export function rankCandidates(
  locator: TargetLocator,
  candidates: ElementSnapshot[],
): CandidateScore[] {
  return candidates
    .filter((c) => c.visible !== false)
    .map((c) => scoreCandidate(locator, c))
    .sort((a, b) => b.score - a.score);
}

/**
 * Prefer exact selector hit; otherwise recover via multi-signal ranking.
 */
export function resolveTarget(
  locator: TargetLocator,
  candidates: ElementSnapshot[],
): {
  element: ElementSnapshot | null;
  recovered: boolean;
  confidence: number;
  signals: CandidateScore["signals"];
  failureReason?: string;
} {
  const visible = candidates.filter((c) => c.visible !== false);

  if (locator.selectorHint) {
    const exact = visible.find(
      (c) => normalize(c.selectorHint) === normalize(locator.selectorHint),
    );
    if (exact) {
      return {
        element: exact,
        recovered: false,
        confidence: 1,
        signals: [
          { id: "selector", label: "Primary selector", matched: true },
        ],
      };
    }
  }

  const ranked = rankCandidates(locator, visible);
  const best = ranked[0];
  if (!best || best.score < 0.55) {
    return {
      element: null,
      recovered: false,
      confidence: best?.score ?? 0,
      signals: best?.signals ?? [],
      failureReason: "No confident match for recorded target",
    };
  }

  const usedSelector =
    Boolean(locator.selectorHint) &&
    normalize(best.element.selectorHint) === normalize(locator.selectorHint);

  return {
    element: best.element,
    recovered: !usedSelector,
    confidence: best.score,
    signals: best.signals,
  };
}

export function toRecoveryProposal(
  fieldId: string,
  ranked: CandidateScore | undefined,
): RecoveryProposal | null {
  if (!ranked || ranked.score < 0.55) return null;
  return {
    fieldId,
    confidence: ranked.score,
    candidateDescription: `${ranked.element.nearbyLabel ?? ranked.element.accessibleName ?? "element"} = “${ranked.element.text}”`,
    signals: ranked.signals.filter((s) => s.matched).map((s) => s.label),
  };
}
