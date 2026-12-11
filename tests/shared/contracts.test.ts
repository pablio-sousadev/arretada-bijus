import { describe, it, expect } from "vitest";
import {
  AdminLoginSchema,
  AvailabilityPatchSchema,
  CreateProductSchema,
  UpdateProductSchema,
  UploadSignatureResponseSchema,
  formatPriceCents,
} from "../../shared/contracts";
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  normalizeWhatsAppNumber,
} from "../../shared/whatsapp";

const base = { category_id: 1, name: "Brinco", price_cents: 1000, image_url: "/seed/brinco.jpg" };

describe("shared contracts & whatsapp", () => {
  it("rejects negative price_cents and formats BRL", () => {
    expect(() => CreateProductSchema.parse({ ...base, price_cents: -10 })).toThrow();
    expect(formatPriceCents(1590)).toBe("R$ 15,90");
    expect(formatPriceCents(550)).toBe("R$ 5,50");
    expect(formatPriceCents(123456)).toBe("R$ 1.234,56");
    expect(formatPriceCents(1590)).not.toContain("\u00a0");
  });

  it("applies create defaults and trims name", () => {
    const p = CreateProductSchema.parse({ ...base, name: "  Brinco  " });
    expect(p.name).toBe("Brinco");
    expect(p.variations).toEqual([]);
    expect(p.tags).toEqual([]);
    expect(p.is_available).toBe(true);
  });

  it("validates image_url", () => {
    expect(CreateProductSchema.safeParse({ ...base, image_url: "https://res.cloudinary.com/x/a.jpg" }).success).toBe(true);
    for (const bad of ["", "http://x.com/a.jpg", "javascript:alert(1)", "seed/a.jpg", "/seed/../etc"]) {
      expect(CreateProductSchema.safeParse({ ...base, image_url: bad }).success).toBe(false);
    }
  });

  it("UpdateProductSchema is partial and AvailabilityPatchSchema requires boolean", () => {
    expect(UpdateProductSchema.safeParse({ price_cents: 500 }).success).toBe(true);
    expect(UpdateProductSchema.safeParse({ price_cents: -1 }).success).toBe(false);
    expect(AvailabilityPatchSchema.safeParse({ is_available: "yes" }).success).toBe(false);
  });

  it("UpdateProductSchema does not inject create defaults and price has a Postgres INTEGER ceiling", () => {
    const parsed = UpdateProductSchema.parse({ price_cents: 4500 });
    expect(parsed).toEqual({ price_cents: 4500 });
    expect(parsed).not.toHaveProperty("variations");
    expect(parsed).not.toHaveProperty("tags");
    expect(parsed).not.toHaveProperty("is_available");
    expect(CreateProductSchema.safeParse({ ...base, price_cents: 2_147_483_647 }).success).toBe(true);
    expect(CreateProductSchema.safeParse({ ...base, price_cents: 2_147_483_648 }).success).toBe(false);
    expect(UpdateProductSchema.safeParse({ price_cents: 2_147_483_648 }).success).toBe(false);
  });

  it("AdminLoginSchema trims and validates email", () => {
    expect(AdminLoginSchema.parse({ email: "  a@b.com ", password: "x" }).email).toBe("a@b.com");
    expect(AdminLoginSchema.safeParse({ email: "nope", password: "x" }).success).toBe(false);
    expect(AdminLoginSchema.safeParse({ email: "a@b.com", password: "" }).success).toBe(false);
  });

  it("UploadSignatureResponseSchema discriminates by mode", () => {
    expect(UploadSignatureResponseSchema.safeParse({ mode: "dev_stub", fallback_url: "/seed/x.jpg" }).success).toBe(true);
    expect(
      UploadSignatureResponseSchema.safeParse({
        mode: "cloudinary", cloud_name: "c", api_key: "k", timestamp: 1, folder: "f", signature: "s",
      }).success,
    ).toBe(true);
    expect(UploadSignatureResponseSchema.safeParse({ mode: "cloudinary", cloud_name: "c" }).success).toBe(false);
    expect(UploadSignatureResponseSchema.safeParse({ mode: "other" }).success).toBe(false);
  });

  it("normalizes whatsapp numbers", () => {
    expect(normalizeWhatsAppNumber("")).toBeNull();
    expect(normalizeWhatsAppNumber(null)).toBeNull();
    expect(normalizeWhatsAppNumber("123")).toBeNull();
    expect(normalizeWhatsAppNumber("(89) 99999-1234")).toBe("5589999991234");
    expect(normalizeWhatsAppNumber("+55 89 99999-1234")).toBe("5589999991234");
    expect(normalizeWhatsAppNumber("8933331234")).toBe("558933331234");
    expect(buildWhatsAppUrl(null, "Oi")).toBeNull();
  });

  it("builds delivery message and url", () => {
    const msg = buildWhatsAppOrderMessage({
      customerName: "Maria",
      deliveryType: "delivery",
      address: "Centro, perto da praça",
      paymentMethod: "Pix",
      items: [{ name: "Bolsa Tote", variation: "Caramelo", quantity: 1, priceCents: 4500 }],
      deliveryNote: "Taxa a combinar no WhatsApp",
    });
    expect(msg).toContain("Bolsa Tote (Caramelo)");
    expect(msg).toContain("R$ 45,00");
    expect(msg).toContain("Entrega em Curimatá: Centro, perto da praça");
    expect(msg).toContain("Taxa a combinar no WhatsApp");
    expect(msg).toContain("Pagamento: Pix");
    expect(buildWhatsAppUrl("5589999991234", msg)).toMatch(/^https:\/\/wa\.me\/5589999991234\?text=/);
  });

  it("builds pickup message with totals and observation", () => {
    const msg = buildWhatsAppOrderMessage({
      deliveryType: "pickup",
      paymentMethod: "Dinheiro",
      items: [
        { name: "Brinco", quantity: 2, priceCents: 550 },
        { name: "Batom", variation: null, quantity: 1, priceCents: 1000 },
      ],
      observation: "Passo às 17h",
      storeAddress: "Av. Barão do Paraim",
    });
    expect(msg).toContain("2x Brinco");
    expect(msg).toContain("Total dos itens: R$ 21,00");
    expect(msg).toContain("Retirar na loja (Av. Barão do Paraim)");
    expect(msg).not.toContain("Entrega em Curimatá");
    expect(msg).toContain("Observação: Passo às 17h");
  });
});
