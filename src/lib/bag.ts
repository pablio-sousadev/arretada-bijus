import type { Product } from "../../shared/contracts";

export const BAG_STORAGE_KEY = "arretada_bijus_bag_v1";

export type QuickChip = "all" | "under30" | "aco-inox" | "infantil";

export interface ProductFilter {
  categoryId: number | null;
  query: string;
  quickChip: QuickChip;
}

export interface BagItem {
  productId: string;
  name: string;
  priceCents: number;
  imageUrl: string;
  variation: string | null;
  quantity: number;
}

export const TAG_LABELS: Record<string, string> = {
  "aco-inox": "Aço Inox",
  hipoalergenico: "Hipoalergênico",
  infantil: "Infantil",
  kit: "Kit / Mimo",
  destaque: "Destaque",
};

export function formatTagLabel(tag: string): string {
  return TAG_LABELS[tag] ?? tag;
}

const itemKey = (productId: string, variation: string | null) =>
  `${productId}::${variation?.trim() ?? ""}`;

export function addToBag(
  items: BagItem[],
  candidate: Omit<BagItem, "quantity">,
  quantity = 1,
): BagItem[] {
  const normalizedVariation = candidate.variation?.trim() || null;
  const key = itemKey(candidate.productId, normalizedVariation);
  const existingIndex = items.findIndex(
    (item) => itemKey(item.productId, item.variation) === key,
  );

  if (existingIndex >= 0) {
    return items.map((item, idx) =>
      idx === existingIndex
        ? { ...item, quantity: item.quantity + quantity }
        : item,
    );
  }

  return [
    ...items,
    {
      ...candidate,
      variation: normalizedVariation,
      quantity,
    },
  ];
}

export function updateBagQuantity(
  items: BagItem[],
  productId: string,
  variation: string | null,
  nextQuantity: number,
): BagItem[] {
  const key = itemKey(productId, variation?.trim() || null);
  if (nextQuantity <= 0) {
    return items.filter((item) => itemKey(item.productId, item.variation) !== key);
  }
  return items.map((item) =>
    itemKey(item.productId, item.variation) === key
      ? { ...item, quantity: nextQuantity }
      : item,
  );
}

export function removeFromBag(
  items: BagItem[],
  productId: string,
  variation: string | null,
): BagItem[] {
  const key = itemKey(productId, variation?.trim() || null);
  return items.filter((item) => itemKey(item.productId, item.variation) !== key);
}

export function getBagCount(items: BagItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

export function getBagTotalCents(items: BagItem[]): number {
  return items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);
}

export function reconcileBagWithCatalog(
  items: BagItem[],
  liveProducts: Product[],
): { validItems: BagItem[]; removedNames: string[] } {
  const byId = new Map(liveProducts.map((p) => [p.id, p]));
  const validItems: BagItem[] = [];
  const removedNames: string[] = [];

  for (const item of items) {
    const live = byId.get(item.productId);
    const label = item.variation ? `${item.name} (${item.variation})` : item.name;

    if (!live || !live.is_available) {
      removedNames.push(label);
      continue;
    }

    if (live.variations.length > 0) {
      if (!item.variation || !live.variations.includes(item.variation)) {
        removedNames.push(label);
        continue;
      }
    }

    validItems.push({
      ...item,
      name: live.name,
      priceCents: live.price_cents,
      imageUrl: live.image_url,
      variation: live.variations.length > 0 ? item.variation : null,
    });
  }

  return { validItems, removedNames };
}

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

export function filterProducts(products: Product[], filter: ProductFilter): Product[] {
  const q = normalizeText(filter.query);

  return products.filter((product) => {
    if (filter.categoryId !== null && product.category_id !== filter.categoryId) {
      return false;
    }

    if (filter.quickChip === "under30" && product.price_cents > 3000) {
      return false;
    }
    if (filter.quickChip === "aco-inox" && !product.tags.includes("aco-inox")) {
      return false;
    }
    if (filter.quickChip === "infantil" && !product.tags.includes("infantil")) {
      return false;
    }

    if (q) {
      const haystack = normalizeText(
        [
          product.name,
          product.description ?? "",
          ...product.tags,
          ...product.variations,
        ].join(" "),
      );
      if (!haystack.includes(q)) return false;
    }

    return true;
  });
}

export function loadBagFromStorage(): BagItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(BAG_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is BagItem =>
        Boolean(item) &&
        typeof item.productId === "string" &&
        typeof item.name === "string" &&
        typeof item.priceCents === "number" &&
        typeof item.imageUrl === "string" &&
        (typeof item.variation === "string" || item.variation === null) &&
        typeof item.quantity === "number" &&
        item.quantity > 0,
    );
  } catch {
    return [];
  }
}

export function saveBagToStorage(items: BagItem[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}
