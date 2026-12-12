import { describe, it, expect } from "vitest";
import type { Product } from "../../shared/contracts";
import {
  addToBag,
  filterProducts,
  getBagCount,
  getBagTotalCents,
  reconcileBagWithCatalog,
  removeFromBag,
  updateBagQuantity,
} from "../../src/lib/bag";

const SAMPLE_PRODUCTS: Product[] = [
  {
    id: "p1",
    category_id: 1,
    name: "Bracelete Aço Inox Liso",
    description: "Hipoalergênico e resistente",
    price_cents: 2200,
    image_url: "/seed/bracelete-aco-inox.jpg",
    image_public_id: null,
    variations: ["Dourado", "Prateado"],
    tags: ["aco-inox"],
    is_available: true,
  },
  {
    id: "p2",
    category_id: 4,
    name: "Bolsa Tote com Lenço",
    description: "Estruturada com lenço na alça",
    price_cents: 5990,
    image_url: "/seed/bolsa-tote-lenco.jpg",
    image_public_id: null,
    variations: ["Caramelo", "Preta", "Marrom"],
    tags: [],
    is_available: true,
  },
  {
    id: "p3",
    category_id: 3,
    name: "Kit Presilhas Laço Infantil",
    description: null,
    price_cents: 990,
    image_url: "/seed/presilha-infantil-laco.jpg",
    image_public_id: null,
    variations: ["Pink", "Branco"],
    tags: ["infantil", "kit"],
    is_available: true,
  },
];

describe("storefront bag and catalog filtering", () => {
  it("separates different variations of the same product and increments matching ones", () => {
    let bag = addToBag([], {
      productId: "p2",
      name: "Bolsa Tote com Lenço",
      priceCents: 5990,
      imageUrl: "/seed/bolsa-tote-lenco.jpg",
      variation: "Marrom",
    });
    bag = addToBag(bag, {
      productId: "p2",
      name: "Bolsa Tote com Lenço",
      priceCents: 5990,
      imageUrl: "/seed/bolsa-tote-lenco.jpg",
      variation: "Preta",
    });
    bag = addToBag(bag, {
      productId: "p2",
      name: "Bolsa Tote com Lenço",
      priceCents: 5990,
      imageUrl: "/seed/bolsa-tote-lenco.jpg",
      variation: "Marrom",
    });

    expect(bag).toHaveLength(2);
    expect(bag[0].quantity).toBe(2);
    expect(bag[1].quantity).toBe(1);
    expect(getBagCount(bag)).toBe(3);
    expect(getBagTotalCents(bag)).toBe(5990 * 3);

    bag = updateBagQuantity(bag, "p2", "Marrom", 1);
    expect(getBagCount(bag)).toBe(2);

    bag = removeFromBag(bag, "p2", "Preta");
    expect(bag).toHaveLength(1);
  });

  it("removes unavailable or deleted items and syncs live prices on reconcile", () => {
    let bag = addToBag([], {
      productId: "p1",
      name: "Bracelete Aço Inox Liso",
      priceCents: 2000,
      imageUrl: "/seed/bracelete-aco-inox.jpg",
      variation: "Dourado",
    });
    bag = addToBag(bag, {
      productId: "p2",
      name: "Bolsa Tote com Lenço",
      priceCents: 5990,
      imageUrl: "/seed/bolsa-tote-lenco.jpg",
      variation: "Preta",
    });
    bag = addToBag(bag, {
      productId: "p1",
      name: "Bracelete Aço Inox Liso",
      priceCents: 2000,
      imageUrl: "/seed/bracelete-aco-inox.jpg",
      variation: "Ouro Rosa", // variation removed from live product
    });

    const live = [SAMPLE_PRODUCTS[0]]; // p2 removed/sold out; p1 price updated to 2200
    const { validItems, removedNames } = reconcileBagWithCatalog(bag, live);

    expect(validItems).toHaveLength(1);
    expect(validItems[0].priceCents).toBe(2200);
    expect(removedNames).toEqual(["Bolsa Tote com Lenço (Preta)", "Bracelete Aço Inox Liso (Ouro Rosa)"]);
  });

  it("filters by categoryId, search query (accent-insensitive), under30, aco-inox and infantil", () => {
    expect(
      filterProducts(SAMPLE_PRODUCTS, { categoryId: null, query: "", quickChip: "under30" }).map((p) => p.id),
    ).toEqual(["p1", "p3"]);

    expect(
      filterProducts(SAMPLE_PRODUCTS, { categoryId: 4, query: "", quickChip: "all" }).map((p) => p.id),
    ).toEqual(["p2"]);

    expect(
      filterProducts(SAMPLE_PRODUCTS, { categoryId: null, query: "", quickChip: "aco-inox" }).map((p) => p.id),
    ).toEqual(["p1"]);

    expect(
      filterProducts(SAMPLE_PRODUCTS, { categoryId: null, query: "", quickChip: "infantil" }).map((p) => p.id),
    ).toEqual(["p3"]);

    expect(
      filterProducts(SAMPLE_PRODUCTS, { categoryId: null, query: "aco inox", quickChip: "all" }).map((p) => p.id),
    ).toEqual(["p1"]);
  });
});
