import { resolveTarget } from "../recovery";
import type {
  BrowserDriver,
  ElementSnapshot,
  FindResult,
  TargetLocator,
} from "../types";
import type { DemoPageState } from "./scenarios";

/**
 * In-memory browser driver for demos and unit tests.
 * Swap for a Chrome extension / Playwright driver later.
 */
export class DemoBrowserDriver implements BrowserDriver {
  private url: string;
  private elements: ElementSnapshot[];

  constructor(page: DemoPageState) {
    this.url = page.url;
    this.elements = [...page.elements];
  }

  reset(page: DemoPageState): void {
    this.url = page.url;
    this.elements = [...page.elements];
  }

  getUrl(): string {
    return this.url;
  }

  async navigate(url: string): Promise<void> {
    this.url = url;
  }

  async click(target: TargetLocator): Promise<FindResult> {
    const resolved = resolveTarget(
      { ...target, expectedType: undefined },
      this.elements.filter((e) => e.clickable),
    );
    if (!resolved.element) {
      // Also allow clicking non-clickable labeled nodes in demo pages
      const fallback = resolveTarget(target, this.elements);
      if (!fallback.element) {
        return {
          element: null,
          recovered: false,
          failureReason: resolved.failureReason,
          confidence: resolved.confidence,
          recoverySignals: resolved.signals,
        };
      }
      return {
        element: fallback.element,
        recovered: fallback.recovered,
        confidence: fallback.confidence,
        recoverySignals: fallback.signals,
      };
    }
    return {
      element: resolved.element,
      recovered: resolved.recovered,
      confidence: resolved.confidence,
      recoverySignals: resolved.signals,
    };
  }

  async find(target: TargetLocator): Promise<FindResult> {
    const resolved = resolveTarget(target, this.elements);
    return {
      element: resolved.element,
      recovered: resolved.recovered,
      confidence: resolved.confidence,
      recoverySignals: resolved.signals,
      failureReason: resolved.failureReason,
    };
  }

  async extractText(target: TargetLocator): Promise<{
    raw: string | null;
    find: FindResult;
  }> {
    const find = await this.find(target);
    if (!find.element) {
      return { raw: null, find };
    }
    return { raw: find.element.text, find };
  }

  async dispose(): Promise<void> {
    // In-memory driver — nothing to close.
  }
}
