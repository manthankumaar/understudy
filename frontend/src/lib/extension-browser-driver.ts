import type {
  BrowserDriver,
  FindResult,
  TargetLocator,
} from "@understudy/automation-core";
import { pingExtension, replayClick, replayExtract, replayFinish, replayNavigate } from "@/lib/extension";

function toFindResult(result: {
  find: FindResult;
}): FindResult {
  return result.find;
}

/**
 * Replays taught checks against the live tab via the Chrome extension.
 * Used for non-demo flows (e.g. YouTube) where in-memory snapshots would
 * freeze the originally tagged titles.
 */
export class ExtensionBrowserDriver implements BrowserDriver {
  private url = "";

  getUrl(): string {
    return this.url;
  }

  async navigate(url: string): Promise<void> {
    const available = await pingExtension();
    if (!available) {
      throw new Error(
        "Install or reload the Understudy Chrome extension to replay this check on the live page.",
      );
    }
    await replayNavigate(url);
    this.url = url;
  }

  async click(target: TargetLocator): Promise<FindResult> {
    const result = await replayClick({
      selectorHint: target.selectorHint,
      accessibleName: target.accessibleName,
      nearbyLabel: target.nearbyLabel,
      occurrence: target.occurrence,
    });
    return toFindResult(result);
  }

  async find(target: TargetLocator): Promise<FindResult> {
    const result = await replayExtract(target);
    return toFindResult(result);
  }

  async extractText(target: TargetLocator): Promise<{
    raw: string | null;
    find: FindResult;
  }> {
    const result = await replayExtract({
      selectorHint: target.selectorHint,
      accessibleName: target.accessibleName,
      nearbyLabel: target.nearbyLabel,
      occurrence: target.occurrence,
    });
    return { raw: result.raw, find: result.find };
  }

  async dispose(): Promise<void> {
    await replayFinish();
  }
}
