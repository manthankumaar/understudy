import type {
  RecordedStepDraft,
  RecordedValueDraft,
  RecordingMode,
} from "../shared/messages";
import {
  isVolatileValueText,
  nearbyLabelFor,
  resolveTrackedTarget,
  stableCssPath,
  visibleText,
} from "./locator";

type CaptureHandlers = {
  mode: Extract<RecordingMode, "recording" | "selecting_value">;
  onStep: (step: RecordedStepDraft) => void;
  onValue: (value: RecordedValueDraft) => void;
};

let active: CaptureHandlers | null = null;
let outline: HTMLDivElement | null = null;
let attached = false;

function ensureOutline(): HTMLDivElement {
  if (outline) return outline;
  outline = document.createElement("div");
  outline.id = "understudy-outline";
  Object.assign(outline.style, {
    position: "fixed",
    pointerEvents: "none",
    zIndex: "2147483646",
    border: "2px solid #0f766e",
    borderRadius: "6px",
    background: "rgba(15, 118, 110, 0.08)",
    transition: "all 80ms ease-out",
    display: "none",
  } as CSSStyleDeclaration);
  document.documentElement.appendChild(outline);
  return outline;
}

function hideOutline(): void {
  if (outline) outline.style.display = "none";
}

function placeOutline(el: Element): void {
  const box = ensureOutline();
  const rect = el.getBoundingClientRect();
  if (rect.width < 2 || rect.height < 2) {
    hideOutline();
    return;
  }
  box.style.display = "block";
  box.style.left = `${rect.left}px`;
  box.style.top = `${rect.top}px`;
  box.style.width = `${rect.width}px`;
  box.style.height = `${rect.height}px`;
}

function readableName(el: Element): string {
  const html = el as HTMLElement;
  const aria = html.getAttribute("aria-label")?.trim();
  if (aria && !isVolatileValueText(aria)) return aria;
  const label = nearbyLabelFor(el);
  if (label) return label;
  const text = visibleText(el);
  if (text && !isVolatileValueText(text)) return text.slice(0, 80);
  const title = html.getAttribute("title")?.trim();
  if (title && !isVolatileValueText(title)) return title;
  return html.tagName.toLowerCase();
}

function isOurUi(el: Element | null): boolean {
  return Boolean(
    el?.closest("#understudy-recording-root, #understudy-outline"),
  );
}

function onPointerMove(event: PointerEvent): void {
  if (!active) return;
  const target = event.target as Element | null;
  if (!target || isOurUi(target)) {
    hideOutline();
    return;
  }
  placeOutline(target);
}

function onClick(event: MouseEvent): void {
  if (!active) return;
  const target = event.target as Element | null;
  if (!target || isOurUi(target)) return;

  const now = new Date().toISOString();

  // Only intercept the page while tagging a value — teaching must let
  // links/buttons navigate so the user can walk the real portal path.
  if (active.mode === "selecting_value") {
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();

    const valueEl = resolveTrackedTarget(target);
    const rawText = visibleText(valueEl);
    const nearbyLabel = nearbyLabelFor(valueEl);
    const name = guessFieldName(rawText, nearbyLabel, readableName(valueEl));
    active.onValue({
      name,
      rawText: rawText || name,
      selectorHint: stableCssPath(valueEl),
      accessibleName: nearbyLabel || (isVolatileValueText(rawText) ? undefined : name),
      nearbyLabel,
      timestamp: now,
    });
    return;
  }

  const name = readableName(target);
  active.onStep({
    kind: "click",
    summary: `Clicked “${name.slice(0, 60)}”`,
    selectorHint: stableCssPath(target),
    accessibleName: name,
    nearbyLabel: nearbyLabelFor(target),
    url: location.href,
    timestamp: now,
  });
}

function guessFieldName(
  rawText: string,
  nearbyLabel: string | undefined,
  fallback: string,
): string {
  if (nearbyLabel && !isVolatileValueText(nearbyLabel)) {
    return nearbyLabel.slice(0, 40);
  }
  const lower = `${rawText} ${fallback}`.toLowerCase();
  if (lower.includes("stock") || lower.includes("qty") || lower.includes("units")) {
    return "Stock";
  }
  if (rawText.includes("$") || lower.includes("price")) return "Price";
  if (lower.includes("sku")) return "SKU";
  if (isVolatileValueText(rawText)) return "Value";
  return fallback.slice(0, 40) || "Tracked value";
}

function onKeyDown(event: KeyboardEvent): void {
  if (!active) return;
  if (event.key === "Escape" && active.mode === "selecting_value") {
    try {
      if (!chrome.runtime?.id) {
        stopInteractionCapture();
        return;
      }
      void chrome.runtime.sendMessage({ type: "CANCEL_VALUE_SELECT" });
    } catch {
      stopInteractionCapture();
    }
  }
}

export function startInteractionCapture(handlers: CaptureHandlers): void {
  active = handlers;
  if (attached) return;
  attached = true;
  document.addEventListener("pointermove", onPointerMove, true);
  document.addEventListener("click", onClick, true);
  document.addEventListener("keydown", onKeyDown, true);
}

export function stopInteractionCapture(): void {
  active = null;
  hideOutline();
  if (!attached) return;
  attached = false;
  document.removeEventListener("pointermove", onPointerMove, true);
  document.removeEventListener("click", onClick, true);
  document.removeEventListener("keydown", onKeyDown, true);
}
