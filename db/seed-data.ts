import type { StoreSettings } from "../shared/contracts";

export const SEED_CATEGORIES = [
  { slug: "bijuterias", name: "Bijuterias", sort_order: 1 },
  { slug: "makes", name: "Makes", sort_order: 2 },
  { slug: "acessorios", name: "Acessórios", sort_order: 3 },
  { slug: "bolsas", name: "Bolsas", sort_order: 4 },
] as const;

export const SEED_SETTINGS: Omit<StoreSettings, "updated_at"> = {
  store_name: "Arretada Bijus",
  whatsapp_number: null,
  promo_banner: null,
  promo_banner_active: false,
  address: "Av. Barão do Paraim, Curimatá-PI",
  opening_hours: "Seg a Sex: 08:00–12:30 / 14:00–18:00 · Sáb: 08:00–14:00",
  delivery_note: "Taxa de entrega a combinar pelo WhatsApp",
  payment_methods: ["Pix", "Cartão", "Dinheiro"],
};

type SeedProduct = {
  category: (typeof SEED_CATEGORIES)[number]["slug"];
  name: string;
  price_cents: number;
  image_url: string;
  variations: string[];
  tags: string[];
};

export const SEED_PRODUCTS: SeedProduct[] = [
  { category: "bijuterias", name: "Bracelete Aço Inox Liso", price_cents: 2200, image_url: "/seed/bracelete-aco-inox.jpg", variations: ["Dourado", "Prateado"], tags: ["aco-inox"] },
  { category: "bijuterias", name: "Maxibrinco Orgânico Dourado", price_cents: 1890, image_url: "/seed/maxibrinco-organico.jpg", variations: ["Dourado"], tags: [] },
  { category: "bijuterias", name: "Trio Argolas Aço Inox", price_cents: 1500, image_url: "/seed/argola-aco-inox.jpg", variations: ["Dourado", "Prateado"], tags: ["aco-inox"] },
  { category: "bijuterias", name: "Kit Pulseiras Miçanga Infantil", price_cents: 1200, image_url: "/seed/kit-pulseiras-infantil.jpg", variations: ["Rosa", "Lilás", "Colorido"], tags: ["infantil", "kit"] },
  { category: "makes", name: "Sérum Facial Dermachem", price_cents: 1690, image_url: "/seed/serum-derma-chem.jpg", variations: ["Vitamina C", "Ácido Hialurônico"], tags: [] },
  { category: "makes", name: "Gloss Labial Vivai", price_cents: 1000, image_url: "/seed/gloss-vivai.jpg", variations: ["Incolor", "Rosa Glow", "Cereja"], tags: [] },
  { category: "makes", name: "Paleta de Sombras Belle Angel", price_cents: 1990, image_url: "/seed/paleta-belle-angel.jpg", variations: ["Nude", "Rosé"], tags: [] },
  { category: "makes", name: "Máscara de Cílios Dapop", price_cents: 1490, image_url: "/seed/mascara-cilios-dapop.jpg", variations: [], tags: [] },
  { category: "makes", name: "Água Micelar Sarah's Beauty", price_cents: 1390, image_url: "/seed/agua-micelar-sarahs.jpg", variations: [], tags: [] },
  { category: "makes", name: "Esponja Gota Chanfrada Griffty", price_cents: 550, image_url: "/seed/esponja-gota-griffty.jpg", variations: ["Rosa", "Bege"], tags: [] },
  { category: "acessorios", name: "Escova Polvo Desembaraçadora", price_cents: 1800, image_url: "/seed/escova-polvo.jpg", variations: ["Rosa", "Preta", "Lilás"], tags: [] },
  { category: "acessorios", name: "Kit Presilhas Laço Infantil", price_cents: 990, image_url: "/seed/presilha-infantil-laco.jpg", variations: ["Pink", "Branco"], tags: ["infantil", "kit"] },
  { category: "bolsas", name: "Bolsa Tote com Lenço", price_cents: 5990, image_url: "/seed/bolsa-tote-lenco.jpg", variations: ["Caramelo", "Preta", "Marrom"], tags: [] },
  { category: "bolsas", name: "Bolsa Baguete Clássica", price_cents: 4990, image_url: "/seed/bolsa-baguete-classica.jpg", variations: ["Preta", "Off-white"], tags: [] },
];
