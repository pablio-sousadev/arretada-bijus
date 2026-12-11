import { z } from "zod";

export const CategorySchema = z.object({
  id: z.number().int().positive(),
  slug: z.string().min(1),
  name: z.string().min(1),
  sort_order: z.number().int().min(0),
});
export type Category = z.infer<typeof CategorySchema>;

/** Aceita `/seed/...` (prévia local) ou `https://...` (ex.: Cloudinary). */
const ImageUrlSchema = z
  .string()
  .refine(
    (value) => {
      if (value.startsWith("/seed/")) return !value.includes("..");
      try {
        return new URL(value).protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "image_url must be a /seed/... path or an https:// URL" },
  );

export const ProductSchema = z.object({
  id: z.string().min(1),
  category_id: z.number().int().positive(),
  name: z.string().trim().min(1).max(160),
  description: z.string().trim().max(1000).nullable(),
  price_cents: z.number().int().min(0).max(2_147_483_647), // INTEGER do Postgres
  image_url: ImageUrlSchema,
  image_public_id: z.string().nullable(),
  variations: z.array(z.string()),
  tags: z.array(z.string()),
  is_available: z.boolean(),
  created_at: z.string().optional(),
  updated_at: z.string().optional(),
});
export type Product = z.infer<typeof ProductSchema>;

const ProductBaseSchema = ProductSchema.omit({ id: true, created_at: true, updated_at: true });

export const CreateProductSchema = ProductBaseSchema.extend({
  description: z.string().trim().max(1000).nullable().optional(),
  image_public_id: z.string().nullable().optional(),
  variations: z.array(z.string()).optional().default([]),
  tags: z.array(z.string()).optional().default([]),
  is_available: z.boolean().optional().default(true),
});
export type CreateProductInput = z.input<typeof CreateProductSchema>;

// Sem `.default(...)`: campos ausentes no PUT não podem sobrescrever o que já está salvo.
export const UpdateProductSchema = ProductBaseSchema.partial().extend({
  description: z.string().trim().max(1000).nullable().optional(),
  image_public_id: z.string().nullable().optional(),
});
export type UpdateProductInput = z.input<typeof UpdateProductSchema>;

export const AvailabilityPatchSchema = z.object({ is_available: z.boolean() });

export const StoreSettingsSchema = z.object({
  store_name: z.string().min(1).max(120),
  whatsapp_number: z.string().nullable(),
  promo_banner: z.string().max(240).nullable(),
  promo_banner_active: z.boolean(),
  address: z.string().min(1).max(240),
  opening_hours: z.string().min(1).max(240),
  delivery_note: z.string().min(1).max(300),
  payment_methods: z.array(z.string()).min(1),
  updated_at: z.string().optional(),
});
export type StoreSettings = z.infer<typeof StoreSettingsSchema>;

export const UpdateSettingsSchema = StoreSettingsSchema.omit({ updated_at: true }).partial();
export type UpdateSettingsInput = z.input<typeof UpdateSettingsSchema>;

export const AdminLoginSchema = z.object({
  email: z.string().trim().pipe(z.email()),
  password: z.string().min(1),
});

export const CatalogResponseSchema = z.object({
  settings: StoreSettingsSchema,
  categories: z.array(CategorySchema),
  products: z.array(ProductSchema),
});
export type CatalogResponse = z.infer<typeof CatalogResponseSchema>;

export const UploadSignatureResponseSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("cloudinary"),
    cloud_name: z.string().min(1),
    api_key: z.string().min(1),
    timestamp: z.number().int().positive(),
    folder: z.string().min(1),
    signature: z.string().min(1),
  }),
  z.object({
    mode: z.literal("dev_stub"),
    fallback_url: z.string().min(1),
  }),
]);
export type UploadSignatureResponse = z.infer<typeof UploadSignatureResponseSchema>;

/** 1590 -> "R$ 15,90" (espaço ASCII, sem Intl/NBSP). */
export function formatPriceCents(priceCents: number): string {
  const cents = Math.round(priceCents);
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  const reais = Math.floor(abs / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const rest = String(abs % 100).padStart(2, "0");
  return `${sign}R$ ${reais},${rest}`;
}
