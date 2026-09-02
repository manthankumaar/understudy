export type SupplierScenario =
  | "normal"
  | "selector-drift"
  | "dom-reorder"
  | "overlay"
  | "sold-out"
  | "wrong-type"
  | "missing"
  | "extreme-value"
  | "duplicate-label"
  | "locale-change";

export const SUPPLIER_SCENARIOS: {
  id: SupplierScenario;
  label: string;
  description: string;
}[] = [
  { id: "normal", label: "Normal", description: "Baseline inventory page" },
  {
    id: "selector-drift",
    label: "Selector drift",
    description: "Class-based hooks renamed",
  },
  {
    id: "dom-reorder",
    label: "DOM reorder",
    description: "Fields reordered in the layout",
  },
  { id: "overlay", label: "Overlay", description: "Modal covers the value" },
  { id: "sold-out", label: "Sold out", description: "Stock becomes text" },
  {
    id: "wrong-type",
    label: "Wrong type",
    description: "Currency shown where stock should be",
  },
  { id: "missing", label: "Missing", description: "Stock field removed" },
  {
    id: "extreme-value",
    label: "Extreme value",
    description: "Stock far outside contract range",
  },
  {
    id: "duplicate-label",
    label: "Duplicate label",
    description: "Two “Stock remaining” labels",
  },
  {
    id: "locale-change",
    label: "Locale change",
    description: "Price formatting changes",
  },
];

export function parseScenario(value: string | null | undefined): SupplierScenario {
  const match = SUPPLIER_SCENARIOS.find((s) => s.id === value);
  return match?.id ?? "normal";
}

export interface SupplierProduct {
  sku: string;
  name: string;
  warehouse: string;
  deliveryEstimate: string;
  priceInr: number;
  stock: number | string | null;
}

export const MX_MASTER: SupplierProduct = {
  sku: "LOG-MX3S-GRAPHITE",
  name: "Logitech MX Master 3S",
  warehouse: "Pune DC-2",
  deliveryEstimate: "3–5 business days",
  priceInr: 8499,
  stock: 37,
};

export function resolveInventory(scenario: SupplierScenario): {
  product: SupplierProduct;
  stockClassName: string;
  priceLabel: string;
  showOverlay: boolean;
  reorder: boolean;
  duplicateLabel: boolean;
  hideStock: boolean;
} {
  const product = { ...MX_MASTER };
  let stockClassName = "js-stock-remaining";
  let priceLabel = `₹${product.priceInr.toLocaleString("en-IN")}`;
  let showOverlay = false;
  let reorder = false;
  let duplicateLabel = false;
  let hideStock = false;

  switch (scenario) {
    case "selector-drift":
      stockClassName = "inv-qty-v2";
      break;
    case "dom-reorder":
      reorder = true;
      break;
    case "overlay":
      showOverlay = true;
      break;
    case "sold-out":
      product.stock = "Sold out";
      break;
    case "wrong-type":
      product.stock = "₹8,499";
      break;
    case "missing":
      hideStock = true;
      product.stock = null;
      break;
    case "extreme-value":
      product.stock = 9800;
      break;
    case "duplicate-label":
      duplicateLabel = true;
      break;
    case "locale-change":
      priceLabel = `INR ${product.priceInr.toLocaleString("en-IN")}.00`;
      break;
    default:
      break;
  }

  return {
    product,
    stockClassName,
    priceLabel,
    showOverlay,
    reorder,
    duplicateLabel,
    hideStock,
  };
}
