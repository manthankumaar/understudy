import type { ReplayLocator } from "../shared/messages";

const VOLATILE_CLASS =
  /^(active|current|selected|hover|focus|focused|open|show|hidden|disabled|up|down|positive|negative|gain|loss|green_box|red_box|slick-.*|owl-.*|swiper-.*)$/i;

const GENERIC_WRAPPER_CLASS =
  /^(slick-list|slick-track|slick-slide|owl-stage|owl-item|owl-carousel|swiper-wrapper|swiper-slide|carousel|slider)$/i;

const LABEL_CLASS = /^(symbol|label|title|name|heading|caption|ticker)$/i;

const VALUE_CLASS = /value|price|amount|qty|quantity|stock|balance|rate|last/i;

export function visibleText(el: Element): string {
  const html = el as HTMLElement;
  return (html.innerText || html.textContent || "").replace(/\s+/g, " ").trim();
}

export function isVolatileValueText(text: string): boolean {
  const trimmed = text.replace(/\s+/g, " ").trim();
  if (!trimmed) return false;
  const stripped = trimmed.replace(/[\d,.\s+\-%()₹$€£¥:/]/g, "");
  return stripped.length === 0;
}

export function nearbyLabelFor(el: Element): string | undefined {
  const aria = (el as HTMLElement).getAttribute("aria-label")?.trim();
  if (aria && !isVolatileValueText(aria)) return clipLabel(aria);

  const labelledBy = (el as HTMLElement).getAttribute("aria-labelledby")?.trim();
  if (labelledBy) {
    const fromIds = labelledBy
      .split(/\s+/)
      .map((id) => document.getElementById(id))
      .filter((node): node is HTMLElement => Boolean(node))
      .map((node) => visibleText(node))
      .find((text) => text && !isVolatileValueText(text));
    if (fromIds) return clipLabel(fromIds);
  }

  const html = el as HTMLElement;
  if (html.id) {
    const forLabel = document.querySelector(`label[for="${cssEscape(html.id)}"]`);
    const labelText = forLabel ? visibleText(forLabel) : "";
    if (labelText && !isVolatileValueText(labelText)) return clipLabel(labelText);
  }

  let sibling = el.previousElementSibling;
  while (sibling) {
    const labeled = labelFrom(sibling);
    if (labeled) return labeled;
    sibling = sibling.previousElementSibling;
  }

  let node: Element | null = el.parentElement;
  let depth = 0;
  while (node && depth < 5) {
    const labeledChild = [...node.children].find((child) => {
      if (child === el || child.contains(el)) return false;
      return Boolean(labelFrom(child));
    });
    if (labeledChild) {
      const labeled = labelFrom(labeledChild);
      if (labeled) return labeled;
    }

    const own = labelFrom(node);
    if (own && own !== visibleText(el)) return own;

    node = node.parentElement;
    depth += 1;
  }

  return undefined;
}

export function stableCssPath(el: Element): string {
  const parts: string[] = [];
  let node: Element | null = el;
  let depth = 0;

  while (node && depth < 6) {
    const html = node as HTMLElement;
    const tag = node.tagName.toLowerCase();
    const classes = stableClasses(node);

    if (isSkippableWrapper(node, classes) && node !== el) {
      node = node.parentElement;
      continue;
    }

    let part = tag;
    if (html.dataset.field) {
      part += `[data-field="${cssEscape(html.dataset.field)}"]`;
      parts.unshift(part);
      break;
    }
    if (node.id && !isGenericRepeatId(node.id)) {
      part += `#${cssEscape(node.id)}`;
      parts.unshift(part);
      break;
    }
    if (classes.length) part += `.${classes.slice(0, 2).join(".")}`;

    parts.unshift(part);
    node = node.parentElement;
    depth += 1;
  }

  return parts.join(" > ");
}

export function resolveTrackedTarget(el: Element): Element {
  const text = visibleText(el);
  if (!el.children.length) return el;
  if (isVolatileValueText(text) && text.length <= 48) return el;

  const preferred =
    el.querySelector("[data-field]") ||
    el.querySelector("[data-testid]") ||
    [...el.querySelectorAll("div, span, p, td, strong, b")].find((child) =>
      VALUE_CLASS.test(classAttr(child)),
    );
  if (preferred && isVolatileValueText(visibleText(preferred))) return preferred;

  const numericLeaves = [...el.querySelectorAll("div, span, p, td, strong, b, li")].filter(
    (child) => {
      const childText = visibleText(child);
      return (
        isVolatileValueText(childText) &&
        childText.length > 0 &&
        childText.length <= 48 &&
        child.children.length === 0
      );
    },
  );
  const byClass = numericLeaves.find((child) => VALUE_CLASS.test(classAttr(child)));
  if (byClass) return byClass;
  if (numericLeaves.length === 1) return numericLeaves[0]!;
  if (numericLeaves.length > 1 && !isVolatileValueText(text)) {
    return numericLeaves[0]!;
  }
  return el;
}

export function extractableText(el: Element): string {
  const own = visibleText(el);
  if (isVolatileValueText(own) && own.length <= 48) return own;

  const preferred =
    el.querySelector("[data-field]") ||
    el.querySelector("[data-testid]") ||
    [...el.querySelectorAll("div, span, p, strong, b")].find((child) => {
      const text = visibleText(child);
      return VALUE_CLASS.test(classAttr(child)) && isVolatileValueText(text);
    });
  if (preferred) return visibleText(preferred);

  const numericLeaf = [...el.querySelectorAll("div, span, p, strong, b")].find((child) => {
    const text = visibleText(child);
    return isVolatileValueText(text) && text.length > 0 && text.length <= 48;
  });
  if (numericLeaf) return visibleText(numericLeaf);
  return own;
}

export function queryByLocator(
  locator: ReplayLocator,
  mode: "extract" | "click",
): Element[] {
  const occurrence = Math.max(0, locator.occurrence ?? 0);
  const selectorMatches = locator.selectorHint
    ? querySelectorFallbacks(locator.selectorHint).filter(
        (el) => visibleText(el).length > 0,
      )
    : [];

  if (mode === "extract" && locator.nearbyLabel) {
    const labeled = selectorMatches.filter((el) =>
      elementHasNearbyLabel(el, locator.nearbyLabel!),
    );
    if (labeled.length === 1) return labeled;
    if (labeled.length > 0) return labeled;

    const fromLabel = queryByNearbyLabel(
      locator.nearbyLabel,
      locator.selectorHint,
    );
    if (fromLabel.length > 0) return fromLabel;
  }

  if (selectorMatches.length === 1) return selectorMatches;
  if (selectorMatches.length > occurrence) {
    return selectorMatches;
  }

  if (locator.accessibleName && !isVolatileValueText(locator.accessibleName)) {
    const wanted = locator.accessibleName.trim().toLowerCase();
    const labeled = [
      ...document.querySelectorAll("[aria-label], a, button, h1, h2, h3, label, p, span, td, th"),
    ].filter((el) => {
      const html = el as HTMLElement;
      const label = (html.getAttribute("aria-label") || visibleText(el))
        .trim()
        .toLowerCase();
      return label === wanted || (wanted.length >= 12 && label.includes(wanted));
    });
    if (labeled.length > 0) return labeled;
  }

  return selectorMatches;
}

function labelFrom(el: Element): string | undefined {
  const text = visibleText(el);
  if (!text) return undefined;
  const looksLikeLabel = classAttr(el)
    .split(/\s+/)
    .some((token) => LABEL_CLASS.test(token));
  if (looksLikeLabel && !isVolatileValueText(text)) {
    return clipLabel(leadingLabel(text));
  }
  if (text.length > 80) return undefined;
  if (isVolatileValueText(text)) return undefined;
  const lead = leadingLabel(text);
  if (lead && !isVolatileValueText(lead) && lead.length >= 2) return clipLabel(lead);
  return undefined;
}

function leadingLabel(text: string): string {
  const tokens = text.split(/\s+/).filter(Boolean);
  const kept: string[] = [];
  for (const token of tokens) {
    if (isVolatileValueText(token) && /[.%]/.test(token)) break;
    if (isVolatileValueText(token) && token.replace(/[^\d]/g, "").length >= 4) break;
    kept.push(token);
  }
  return kept.join(" ").trim() || text;
}

function clipLabel(value: string): string {
  return value.replace(/\s+/g, " ").trim().slice(0, 80);
}

function elementHasNearbyLabel(el: Element, label: string): boolean {
  const wanted = label.trim().toLowerCase();
  if (!wanted) return false;
  if (nearbyLabelFor(el)?.trim().toLowerCase() === wanted) return true;

  const parent = el.parentElement;
  if (!parent) return false;
  return [...parent.children].some((child) => {
    const text = visibleText(child).trim().toLowerCase();
    return text === wanted || text.startsWith(`${wanted} `);
  });
}

function queryByNearbyLabel(label: string, selectorHint?: string): Element[] {
  const wanted = label.trim().toLowerCase();
  if (!wanted) return [];

  const leaf = selectorHint
    ? selectorHint.split(">").pop()?.trim()
    : undefined;

  const labelEls = [
    ...document.querySelectorAll("p, span, div, label, th, dt, h1, h2, h3, h4, a, td, strong"),
  ]
    .filter((el) => {
      const text = visibleText(el).toLowerCase();
      return text === wanted || text.startsWith(wanted);
    })
    .sort((a, b) => visibleText(a).length - visibleText(b).length);

  const results: Element[] = [];
  for (const labelEl of labelEls) {
    const card = labelEl.parentElement ?? labelEl;
    let value: Element | null = null;
    if (leaf) {
      try {
        value = card.querySelector(leaf);
      } catch {
        value = null;
      }
    }
    if (!value) {
      value =
        nextVolatileSibling(labelEl) ||
        [...card.querySelectorAll("div, span, p, strong")].find((child) =>
          isVolatileValueText(visibleText(child)),
        ) ||
        null;
    }
    if (value && !results.includes(value)) results.push(value);
  }
  return results;
}

function nextVolatileSibling(el: Element): Element | null {
  let sibling = el.nextElementSibling;
  while (sibling) {
    if (isVolatileValueText(visibleText(sibling))) return sibling;
    const nested = [...sibling.querySelectorAll("div, span, p, strong")].find((child) =>
      isVolatileValueText(visibleText(child)),
    );
    if (nested) return nested;
    sibling = sibling.nextElementSibling;
  }
  return null;
}

function querySelectorFallbacks(selector: string): Element[] {
  const parts = selector
    .split(">")
    .map((part) => part.trim())
    .filter(Boolean);
  for (let i = 0; i < parts.length; i += 1) {
    const shortened = parts.slice(i).join(" > ");
    const matches = queryAll(shortened);
    if (matches.length > 0) return matches;
  }
  return [];
}

function queryAll(selector: string): Element[] {
  try {
    return [...document.querySelectorAll(selector)];
  } catch {
    return [];
  }
}

function stableClasses(el: Element): string[] {
  return classAttr(el)
    .split(/\s+/)
    .filter((token) => /^[A-Za-z_-][\w-]*$/.test(token))
    .filter((token) => !VOLATILE_CLASS.test(token))
    .filter((token) => !GENERIC_WRAPPER_CLASS.test(token));
}

function isSkippableWrapper(el: Element, classes: string[]): boolean {
  if (classes.length > 0) return false;
  const raw = classAttr(el);
  return raw.split(/\s+/).some((token) => GENERIC_WRAPPER_CLASS.test(token));
}

function classAttr(el: Element): string {
  return typeof el.className === "string" ? el.className : "";
}

function isGenericRepeatId(id: string): boolean {
  return /^(video-title|dismissible|content|container|items|contents)$/i.test(id);
}

function cssEscape(value: string): string {
  if (typeof CSS !== "undefined" && typeof CSS.escape === "function") {
    return CSS.escape(value);
  }
  return value.replace(/([^\w-])/g, "\\$1");
}
