import type { ReplayLocator } from "../shared/messages";
import {
  extractableText,
  nearbyLabelFor,
  queryByLocator,
  resolveTrackedTarget,
  visibleText,
} from "./locator";

export type LiveFindResult = {
  raw: string | null;
  find: {
    element: {
      id: string;
      text: string;
      accessibleName?: string;
      nearbyLabel?: string;
      selectorHint?: string;
      tagName?: string;
      visible: boolean;
    } | null;
    recovered: boolean;
    confidence?: number;
    failureReason?: string;
  };
};

function snapshot(el: Element, locator: ReplayLocator) {
  const html = el as HTMLElement;
  const text = visibleText(el);
  const nearbyLabel = locator.nearbyLabel || nearbyLabelFor(el);
  const accessibleName =
    html.getAttribute("aria-label")?.trim() || nearbyLabel || text.slice(0, 120);
  return {
    id: html.id || html.tagName.toLowerCase(),
    text,
    accessibleName,
    nearbyLabel,
    selectorHint: locator.selectorHint,
    tagName: html.tagName.toLowerCase(),
    visible: true,
  };
}

function feedCandidates(): Element[] {
  if (!location.hostname.includes("youtube.com")) return [];
  const items = document.querySelectorAll(
    "ytd-rich-item-renderer, ytd-video-renderer, ytd-compact-video-renderer, ytd-grid-video-renderer",
  );
  const titles: Element[] = [];
  for (const item of items) {
    const title =
      item.querySelector("#video-title") ||
      item.querySelector("a#video-title-link") ||
      item.querySelector("h3 a");
    if (title && visibleText(title).length > 0) titles.push(title);
  }
  return titles;
}

export function queryLiveElement(
  locator: ReplayLocator,
  mode: "extract" | "click" = "extract",
): Element | null {
  const occurrence = Math.max(0, locator.occurrence ?? 0);
  if (mode === "extract") {
    const feed = feedCandidates().filter((el) => visibleText(el).length > 0);
    if (feed.length > occurrence) {
      return feed[occurrence] ?? null;
    }
  }

  const matches = queryByLocator(locator, mode);
  const picked =
    matches.length === 1
      ? (matches[0] ?? null)
      : matches.length > occurrence
        ? (matches[occurrence] ?? null)
        : (matches[0] ?? null);
  if (mode === "extract" && picked) return resolveTrackedTarget(picked);
  return picked;
}

export async function waitForLiveElement(
  locator: ReplayLocator,
  timeoutMs = 8000,
  mode: "extract" | "click" = "extract",
): Promise<Element | null> {
  const started = Date.now();
  let found = queryLiveElement(locator, mode);
  while (!found && Date.now() - started < timeoutMs) {
    await new Promise((resolve) => window.setTimeout(resolve, 300));
    found = queryLiveElement(locator, mode);
  }
  return found;
}

export async function extractLive(locator: ReplayLocator): Promise<LiveFindResult> {
  const el = await waitForLiveElement(locator, 8000, "extract");
  if (!el) {
    return {
      raw: null,
      find: {
        element: null,
        recovered: false,
        failureReason: "Couldn’t find this value on the live page.",
      },
    };
  }
  const raw = extractableText(el);
  return {
    raw: raw || null,
    find: {
      element: snapshot(el, locator),
      recovered: false,
      confidence: 1,
    },
  };
}

export async function clickLive(locator: ReplayLocator): Promise<LiveFindResult> {
  const el = await waitForLiveElement(locator, 8000, "click");
  if (!el) {
    return {
      raw: null,
      find: {
        element: null,
        recovered: false,
        failureReason: `Couldn’t find “${locator.accessibleName ?? locator.nearbyLabel ?? "target"}” on the live page.`,
      },
    };
  }
  (el as HTMLElement).click();
  return {
    raw: visibleText(el),
    find: {
      element: snapshot(el, locator),
      recovered: false,
      confidence: 1,
    },
  };
}
