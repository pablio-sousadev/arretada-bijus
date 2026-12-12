import { describe, it, expect, vi } from "vitest";
import {
  centsToPriceInput,
  parsePriceInputToCents,
  uploadProductImage,
} from "../../src/lib/upload";

describe("admin helpers & Cloudinary/dev_stub upload", () => {
  it("parses Brazilian currency strings into integer cents and formats back", () => {
    expect(parsePriceInputToCents("15,90")).toBe(1590);
    expect(parsePriceInputToCents("R$ 30")).toBe(3000);
    expect(parsePriceInputToCents("1.250,50")).toBe(125050);
    expect(parsePriceInputToCents("5.5")).toBe(550);
    expect(parsePriceInputToCents("")).toBeNull();
    expect(parsePriceInputToCents("-10")).toBeNull();
    expect(centsToPriceInput(1590)).toBe("15,90");
    expect(centsToPriceInput(3000)).toBe("30,00");
  });

  it("returns fallback_url when signature responds in dev_stub mode", async () => {
    const file = new File(["img"], "foto.jpg", { type: "image/jpeg" });
    const uploaded = await uploadProductImage(file, async () => ({
      mode: "dev_stub",
      fallback_url: "/seed/placeholder-product.jpg",
    }));
    expect(uploaded).toEqual({
      imageUrl: "/seed/placeholder-product.jpg",
      imagePublicId: null,
    });
  });

  it("uploads directly to Cloudinary when signature responds in cloudinary mode", async () => {
    const file = new File(["img"], "foto.jpg", { type: "image/jpeg" });
    const fakeFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        secure_url: "https://res.cloudinary.com/demo/image/upload/v1/arretada-bijus/abc.jpg",
        public_id: "arretada-bijus/abc",
      }),
    });

    const uploaded = await uploadProductImage(
      file,
      async () => ({
        mode: "cloudinary",
        cloud_name: "demo",
        api_key: "key123",
        timestamp: 1700000000,
        folder: "arretada-bijus",
        signature: "abcdef1234",
      }),
      fakeFetch as unknown as typeof fetch,
    );

    expect(fakeFetch).toHaveBeenCalledOnce();
    expect(fakeFetch.mock.calls[0][0]).toBe(
      "https://api.cloudinary.com/v1_1/demo/image/upload",
    );
    expect(uploaded).toEqual({
      imageUrl: "https://res.cloudinary.com/demo/image/upload/v1/arretada-bijus/abc.jpg",
      imagePublicId: "arretada-bijus/abc",
    });
  });
});
