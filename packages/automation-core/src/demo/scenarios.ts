import type { ElementSnapshot, ReplayScenario } from "../types";

export interface DemoPageState {
  url: string;
  title: string;
  elements: ElementSnapshot[];
}

const PRODUCT_CLICK: ElementSnapshot = {
  id: "el_product",
  text: "MX Master 3S",
  accessibleName: "MX Master 3S",
  nearbyLabel: "Products",
  selectorHint: "a.product-card",
  tagName: "a",
  clickable: true,
};

const INVENTORY_CLICK: ElementSnapshot = {
  id: "el_inventory_nav",
  text: "Inventory",
  accessibleName: "Inventory",
  nearbyLabel: "Product",
  selectorHint: "a.tab-inventory",
  tagName: "a",
  clickable: true,
};

function stockElement(
  overrides: Partial<ElementSnapshot> = {},
): ElementSnapshot {
  return {
    id: "el_stock",
    text: "37",
    accessibleName: "Stock remaining",
    nearbyLabel: "Stock remaining",
    selectorHint: "js-stock-remaining",
    tagName: "span",
    clickable: false,
    visible: true,
    ...overrides,
  };
}

function priceElement(
  overrides: Partial<ElementSnapshot> = {},
): ElementSnapshot {
  return {
    id: "el_price",
    text: "₹8,499",
    accessibleName: "Price",
    nearbyLabel: "Price",
    selectorHint: "js-price",
    tagName: "span",
    clickable: false,
    visible: true,
    ...overrides,
  };
}

/**
 * In-memory supplier inventory page for the demo driver.
 * Mirrors frontend supplier portal scenarios without depending on the DOM.
 */
export function buildSupplierPage(scenario: ReplayScenario): DemoPageState {
  const elements: ElementSnapshot[] = [
    {
      id: "el_products",
      text: "Products",
      accessibleName: "Products",
      nearbyLabel: "Nav",
      selectorHint: "a.nav-products",
      tagName: "a",
      clickable: true,
    },
    PRODUCT_CLICK,
    INVENTORY_CLICK,
  ];

  let stock = stockElement();
  let price = priceElement();

  switch (scenario) {
    case "selector-drift":
      stock = stockElement({ selectorHint: "inv-qty-v2" });
      break;
    case "dom-reorder":
      stock = stockElement({ id: "el_stock_moved", selectorHint: "js-stock-remaining" });
      break;
    case "overlay":
      stock = stockElement({ visible: false });
      break;
    case "sold-out":
      stock = stockElement({ text: "Sold out" });
      break;
    case "wrong-type":
      stock = stockElement({ text: "₹8,499" });
      break;
    case "missing":
      stock = stockElement({ visible: false, text: "" });
      break;
    case "extreme-value":
      stock = stockElement({ text: "9800" });
      break;
    case "duplicate-label":
      elements.push(
        stockElement({
          id: "el_stock_dup",
          text: "12",
          selectorHint: "js-stock-remaining-alt",
        }),
      );
      break;
    case "locale-change":
      price = priceElement({ text: "INR 8,499.00" });
      break;
    default:
      break;
  }

  if (scenario !== "missing" && scenario !== "overlay") {
    elements.push(stock);
  } else if (scenario === "overlay") {
    elements.push(stock);
  }
  elements.push(price);

  return {
    url: "https://supplier-demo.local/products/LOG-MX3S-GRAPHITE/inventory",
    title: "Inventory · MX Master 3S",
    elements,
  };
}

export function buildGenericPage(flowDomain: string): DemoPageState {
  return {
    url: `https://${flowDomain}/`,
    title: flowDomain,
    elements: [
      {
        id: "el_open",
        text: "Open",
        accessibleName: "Open balance",
        nearbyLabel: "Invoices",
        selectorHint: "a.open-balance",
        tagName: "a",
        clickable: true,
      },
      {
        id: "el_balance",
        text: "₹12,450",
        accessibleName: "Outstanding balance",
        nearbyLabel: "Outstanding balance",
        selectorHint: "span.balance-v2",
        tagName: "span",
      },
      {
        id: "el_status",
        text: "—",
        accessibleName: "Review status",
        nearbyLabel: "Review status",
        selectorHint: "span.status",
        tagName: "span",
      },
      {
        id: "el_eta",
        text: "3–5 business days",
        accessibleName: "Delivery estimate",
        nearbyLabel: "Delivery estimate",
        selectorHint: "span.eta",
        tagName: "span",
      },
      {
        id: "el_avail",
        text: "12",
        accessibleName: "Available units",
        nearbyLabel: "Available units",
        selectorHint: "span.avail",
        tagName: "span",
      },
    ],
  };
}
