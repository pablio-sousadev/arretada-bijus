import { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Gem,
  Lock,
  MapPin,
  Search,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import type { CatalogResponse, Product } from "../../shared/contracts";
import { formatPriceCents } from "../../shared/format";
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  type WhatsAppOrderInput,
} from "../../shared/whatsapp";
import { BagDrawer } from "../components/BagDrawer";
import {
  CactusMotif,
  CangaceiroHatMotif,
  SertaoStitchDivider,
  StarMotif,
} from "../components/BrandMotifs";
import { Header } from "../components/Header";
import { ProductCard } from "../components/ProductCard";
import { ProductModal } from "../components/ProductModal";
import { WhatsAppPreviewModal } from "../components/WhatsAppPreviewModal";
import { fetchCatalog } from "../lib/api";
import {
  addToBag,
  filterProducts,
  getBagCount,
  getBagTotalCents,
  loadBagFromStorage,
  reconcileBagWithCatalog,
  removeFromBag,
  saveBagToStorage,
  updateBagQuantity,
  type BagItem,
  type QuickChip,
} from "../lib/bag";

interface StorefrontPageProps {
  onNavigateAdmin: () => void;
}

const QUICK_CHIPS: { id: QuickChip; label: string }[] = [
  { id: "all", label: "Tudo" },
  { id: "under30", label: "Até R$ 30" },
  { id: "aco-inox", label: "Aço Inox" },
  { id: "infantil", label: "Infantil" },
];

const EASE_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];
const EASE_QUINT: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function StorefrontPage({ onNavigateAdmin }: StorefrontPageProps) {
  const [catalog, setCatalog] = useState<CatalogResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [quickChip, setQuickChip] = useState<QuickChip>("all");
  const [query, setQuery] = useState("");

  const [bag, setBag] = useState<BagItem[]>(() => loadBagFromStorage());
  const [removedNotices, setRemovedNotices] = useState<string[]>([]);
  const [bagOpen, setBagOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const [toast, setToast] = useState<{
    id: number;
    name: string;
    imageUrl: string;
  } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [previewState, setPreviewState] = useState<{
    open: boolean;
    message: string;
    url: string | null;
  }>({ open: false, message: "", url: null });

  const loadCatalog = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchCatalog();
      setCatalog(data);
      setBag((prev) => {
        const { validItems, removedNames } = reconcileBagWithCatalog(
          prev,
          data.products,
        );
        if (removedNames.length > 0) {
          setRemovedNotices(removedNames);
        }
        saveBagToStorage(validItems);
        return validItems;
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível carregar o catálogo agora.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCatalog();
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    saveBagToStorage(bag);
  }, [bag]);

  const categoryMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const cat of catalog?.categories ?? []) {
      map.set(cat.id, cat.name);
    }
    return map;
  }, [catalog]);

  const filteredProducts = useMemo(() => {
    if (!catalog) return [];
    return filterProducts(catalog.products, { categoryId, query, quickChip });
  }, [catalog, categoryId, query, quickChip]);

  const bagCount = getBagCount(bag);
  const bagTotalCents = getBagTotalCents(bag);

  const handleAddToBag = (
    product: Product,
    variation: string | null,
    quantity = 1,
  ) => {
    setBag((prev) =>
      addToBag(
        prev,
        {
          productId: product.id,
          name: product.name,
          priceCents: product.price_cents,
          imageUrl: product.image_url,
          variation,
        },
        quantity,
      ),
    );

    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    const label = variation ? `${product.name} (${variation})` : product.name;
    setToast({ id: Date.now(), name: label, imageUrl: product.image_url });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  };

  const handleOpenBag = () => {
    setToast(null);
    if (catalog) {
      setBag((prev) => {
        const { validItems, removedNames } = reconcileBagWithCatalog(
          prev,
          catalog.products,
        );
        if (removedNames.length > 0) {
          setRemovedNotices(removedNames);
        }
        return validItems;
      });
    }
    setBagOpen(true);
  };

  const handleSubmitOrder = (input: WhatsAppOrderInput) => {
    if (!catalog) return;
    const { validItems, removedNames } = reconcileBagWithCatalog(
      bag,
      catalog.products,
    );
    if (removedNames.length > 0) {
      setBag(validItems);
      setRemovedNotices(removedNames);
      return;
    }

    const message = buildWhatsAppOrderMessage(input);
    const url = buildWhatsAppUrl(catalog.settings.whatsapp_number, message);

    setBagOpen(false);
    if (url) {
      window.open(url, "_blank", "noopener,noreferrer");
    }
    setPreviewState({ open: true, message, url });
  };

  if (loading) {
    return (
      <div className="min-h-dvh">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <div className="h-14 w-56 animate-pulse rounded-2xl bg-blush-strong/70" />
          <div className="mt-6 h-44 animate-pulse rounded-3xl bg-brand/20" />
          <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="aspect-[4/6] animate-pulse rounded-2xl bg-surface/80"
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || !catalog) {
    return (
      <main className="flex min-h-dvh items-center justify-center px-4">
        <div className="max-w-sm rounded-3xl border border-line bg-surface p-6 text-center shadow-md">
          <img
            src="/logo.jpg"
            alt="Arretada Bijus"
            width={64}
            height={64}
            className="mx-auto h-16 w-16 rounded-2xl border border-line object-contain p-1"
          />
          <h1 className="mt-4 font-display text-xl font-bold text-earth">
            Ops, a vitrine demorou a abrir
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            {error ?? "Tente atualizar a página em instantes."}
          </p>
          <button
            type="button"
            onClick={() => void loadCatalog()}
            className="mt-5 min-h-11 rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-on-brand transition hover:bg-brand-hover"
          >
            Tentar novamente
          </button>
        </div>
      </main>
    );
  }

  const { settings, categories } = catalog;

  return (
    <div className="min-h-dvh pb-24 md:pb-0">
      <a
        href="#vitrine"
        className="visually-hidden fixed left-4 top-3 z-50 rounded-xl bg-cocoa px-4 py-2.5 text-sm font-bold text-on-brand shadow-lg"
      >
        Pular para a vitrine
      </a>

      <Header
        settings={settings}
        bagCount={bagCount}
        bagTotalCents={bagTotalCents}
        onOpenBag={handleOpenBag}
      />

      <main className="mx-auto max-w-6xl px-4 pt-5 sm:px-6">
        {/* Committed Arretada Brand Hero */}
        <m.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.48, ease: EASE_EXPO }}
          className="arretada-hero-bg relative overflow-hidden rounded-[2rem] border border-brand/30 px-5 py-6 text-on-brand shadow-[0_18px_40px_-20px_oklch(0.45_0.22_350/0.55)] sm:px-8 sm:py-8"
        >
          <CangaceiroHatMotif className="pointer-events-none absolute -right-4 -top-3 h-24 w-44 text-on-brand/12 sm:right-6 sm:top-2 sm:h-28 sm:w-52" />
          <CactusMotif className="pointer-events-none absolute -bottom-3 right-3 h-28 w-24 text-on-brand/12 sm:right-40 sm:h-36 sm:w-28" />
          <StarMotif className="animate-twinkle pointer-events-none absolute left-6 top-4 h-3.5 w-3.5 text-gold/80" />
          <StarMotif className="animate-twinkle-delay pointer-events-none absolute bottom-5 left-1/2 h-3 w-3 text-on-brand/60" />

          <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl">
              <m.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.36, delay: 0.05, ease: EASE_QUINT }}
                className="inline-flex items-center gap-1.5 rounded-full border border-on-brand/25 bg-cocoa/25 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-on-brand"
              >
                <StarMotif className="h-3 w-3 text-gold" />
                <span>Curimatá-PI · Bijus, Makes, Acessórios & Bolsas</span>
              </m.p>

              <m.h1
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.42, delay: 0.11, ease: EASE_EXPO }}
                className="mt-3 font-display text-2xl font-bold leading-[1.12] text-on-brand sm:text-4xl"
              >
                Muito mais que um nome, é personalidade!
              </m.h1>

              <m.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.17, ease: EASE_QUINT }}
                className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-on-brand/92 sm:text-sm"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                  {settings.opening_hours}
                </span>
              </m.p>

              <m.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.22, ease: EASE_QUINT }}
                className="mt-4 flex flex-wrap items-center gap-2.5"
              >
                <m.button
                  type="button"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => {
                    setCategoryId(null);
                    setQuickChip((prev) => (prev === "under30" ? "all" : "under30"));
                  }}
                  className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-bold shadow-sm transition sm:text-sm ${
                    quickChip === "under30"
                      ? "bg-cocoa text-on-brand"
                      : "bg-surface text-earth hover:bg-blush"
                  }`}
                >
                  <Sparkles className="h-4 w-4 text-brand" aria-hidden="true" />
                  <span>Achadinhos até R$ 30</span>
                </m.button>

                <m.button
                  type="button"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => {
                    setCategoryId(null);
                    setQuickChip((prev) => (prev === "aco-inox" ? "all" : "aco-inox"));
                  }}
                  className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 py-2.5 text-xs font-bold transition sm:text-sm ${
                    quickChip === "aco-inox"
                      ? "border-gold bg-cocoa text-on-brand"
                      : "border-on-brand/40 bg-cocoa/20 text-on-brand hover:bg-cocoa/35"
                  }`}
                >
                  <Gem className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                  <span>Aço Inox</span>
                </m.button>
              </m.div>
            </div>

            <m.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.46, delay: 0.14, ease: EASE_EXPO }}
              className="hidden shrink-0 md:flex"
            >
              <div className="animate-gentle-float relative rounded-3xl border-2 border-dashed border-on-brand/45 bg-surface p-3 shadow-xl">
                <img
                  src="/logo.jpg"
                  alt={`Selo ${settings.store_name}`}
                  width={120}
                  height={120}
                  className="h-28 w-28 rounded-2xl object-contain"
                />
                <span className="mt-1.5 block text-center text-[10px] font-bold uppercase tracking-[0.16em] text-earth">
                  Av. Barão do Paraim
                </span>
              </div>
            </m.div>
          </div>
        </m.section>

        <SertaoStitchDivider className="my-5" />

        {/* Search + categories + quick chips */}
        <section
          aria-label="Filtros da vitrine"
          className="space-y-3.5 rounded-3xl border border-line bg-surface p-4 shadow-[0_8px_28px_-18px_oklch(0.45_0.16_350/0.25)] sm:p-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-sm">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar brinco, gloss, escova, bolsa..."
                aria-label="Buscar produtos"
                className="min-h-11 w-full rounded-2xl border border-line bg-canvas/75 py-2.5 pl-10 pr-11 text-sm text-ink transition placeholder:text-muted/85 focus:border-brand focus:bg-surface"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Limpar busca"
                  className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-2xl text-muted hover:text-earth"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
              {QUICK_CHIPS.map((chip) => {
                const active = quickChip === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setQuickChip(chip.id)}
                    className={`relative min-h-11 shrink-0 rounded-full border px-4 py-2 text-xs font-bold transition-colors ${
                      active
                        ? "border-transparent text-on-brand"
                        : "border-line bg-canvas/75 text-earth hover:border-brand/40 hover:bg-blush"
                    }`}
                  >
                    {active ? (
                      <m.span
                        layoutId="quick-chip-pill"
                        transition={{ duration: 0.25, ease: EASE_EXPO }}
                        className="absolute inset-0 rounded-full bg-earth"
                      />
                    ) : null}
                    <span className="relative z-10">{chip.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <nav
            aria-label="Categorias da loja"
            className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5"
          >
            <button
              type="button"
              aria-pressed={categoryId === null}
              onClick={() => setCategoryId(null)}
              className={`relative min-h-11 shrink-0 rounded-2xl border px-4 py-2 text-sm font-bold transition-colors ${
                categoryId === null
                  ? "border-transparent text-on-brand"
                  : "border-line bg-canvas/70 text-earth hover:border-brand/40 hover:bg-blush"
              }`}
            >
              {categoryId === null ? (
                <m.span
                  layoutId="category-pill"
                  transition={{ duration: 0.26, ease: EASE_EXPO }}
                  className="absolute inset-0 rounded-2xl bg-brand shadow-xs"
                />
              ) : null}
              <span className="relative z-10">
                Todas ({catalog.products.length})
              </span>
            </button>

            {categories.map((cat) => {
              const active = categoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCategoryId(cat.id)}
                  className={`relative min-h-11 shrink-0 rounded-2xl border px-4 py-2 text-sm font-bold transition-colors ${
                    active
                      ? "border-transparent text-on-brand"
                      : "border-line bg-canvas/70 text-earth hover:border-brand/40 hover:bg-blush"
                  }`}
                >
                  {active ? (
                    <m.span
                      layoutId="category-pill"
                      transition={{ duration: 0.26, ease: EASE_EXPO }}
                      className="absolute inset-0 rounded-2xl bg-brand shadow-xs"
                    />
                  ) : null}
                  <span className="relative z-10">{cat.name}</span>
                </button>
              );
            })}
          </nav>
        </section>

        {/* Product grid with semantic h2 heading */}
        <section
          id="vitrine"
          aria-labelledby="vitrine-heading"
          className="mt-5 scroll-mt-24"
        >
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <h2
              id="vitrine-heading"
              className="text-xs font-bold uppercase tracking-wider text-earth-soft"
            >
              Vitrine · {filteredProducts.length}{" "}
              {filteredProducts.length === 1
                ? "peça disponível"
                : "peças disponíveis"}
            </h2>
            {categoryId !== null || quickChip !== "all" || query ? (
              <button
                type="button"
                onClick={() => {
                  setCategoryId(null);
                  setQuickChip("all");
                  setQuery("");
                }}
                className="min-h-11 px-2 text-xs font-bold text-brand underline-offset-2 hover:underline"
              >
                Limpar filtros
              </button>
            ) : null}
          </div>

          {filteredProducts.length === 0 ? (
            <m.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, ease: EASE_QUINT }}
              className="rounded-3xl border border-dashed border-earth/30 bg-surface px-6 py-12 text-center"
            >
              <CactusMotif className="mx-auto h-12 w-10 text-brand/60" />
              <p className="mt-2 font-display text-lg font-bold text-earth">
                Nenhuma peça encontrada com esse filtro
              </p>
              <p className="mt-1 text-sm text-muted">
                Tente buscar por outro nome ou volte para ver todas as peças da loja.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCategoryId(null);
                  setQuickChip("all");
                  setQuery("");
                }}
                className="mt-4 min-h-11 rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-on-brand transition hover:bg-brand-hover"
              >
                Ver todo o catálogo
              </button>
            </m.div>
          ) : (
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4">
              {filteredProducts.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  categoryName={categoryMap.get(product.category_id) ?? "Loja"}
                  index={index}
                  onSelectProduct={setSelectedProduct}
                  onQuickAdd={(p) => handleAddToBag(p, null, 1)}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Rich Cangaceiro Cocoa-Brown Boutique Footer */}
      <footer className="relative mt-16 overflow-hidden border-t-4 border-brand bg-cocoa text-blush">
        <CactusMotif className="pointer-events-none absolute -right-2 bottom-0 h-32 w-28 text-on-brand/6" />
        <CangaceiroHatMotif className="pointer-events-none absolute left-6 top-2 h-16 w-28 text-on-brand/6" />

        <div className="relative z-10 mx-auto max-w-6xl px-4 py-9 sm:px-6">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div className="flex items-start gap-3.5">
              <img
                src="/logo.jpg"
                alt={`Logo ${settings.store_name}`}
                width={52}
                height={52}
                loading="lazy"
                className="h-13 w-13 shrink-0 rounded-2xl border border-on-brand/25 bg-surface object-contain p-0.5"
              />
              <div className="space-y-1.5 text-xs text-blush/90">
                <p className="font-display text-lg font-bold text-on-brand">
                  {settings.store_name}
                </p>
                <p className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                  {settings.address}
                </p>
                <p className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                  {settings.opening_hours}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <a
                href="https://www.instagram.com/arretadabijus/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-brand px-4 py-2.5 font-bold text-on-brand shadow-xs transition hover:bg-brand-hover"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>@arretadabijus</span>
              </a>

              <button
                type="button"
                onClick={onNavigateAdmin}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-on-brand/30 bg-on-brand/10 px-4 py-2.5 font-semibold text-blush transition hover:border-on-brand/55 hover:bg-on-brand/20"
              >
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Área da loja</span>
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Animated item-added toast */}
      <AnimatePresence>
        {toast ? (
          <m.div
            key={toast.id}
            role="status"
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.24, ease: EASE_EXPO }}
            className="fixed bottom-20 left-1/2 z-30 flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 items-center gap-3 rounded-2xl border border-brand/25 bg-cocoa px-3.5 py-2.5 text-on-brand shadow-xl md:bottom-6 md:left-auto md:right-6 md:translate-x-0"
          >
            <img
              src={toast.imageUrl}
              alt=""
              width={40}
              height={40}
              className="h-10 w-10 shrink-0 rounded-xl object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1 text-[11px] font-bold text-gold">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Adicionado à sacolinha
              </p>
              <p className="truncate text-xs font-medium text-on-brand">
                {toast.name}
              </p>
            </div>
            <button
              type="button"
              onClick={handleOpenBag}
              className="min-h-11 shrink-0 rounded-xl bg-brand px-3.5 py-2 text-xs font-bold text-on-brand transition hover:bg-brand-hover"
            >
              Ver
            </button>
          </m.div>
        ) : null}
      </AnimatePresence>

      {/* Mobile floating bag bar */}
      <AnimatePresence>
        {bagCount > 0 ? (
          <m.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ duration: 0.28, ease: EASE_EXPO }}
            className="fixed inset-x-0 bottom-0 z-20 border-t border-brand/25 bg-surface/95 px-4 py-3 backdrop-blur-md md:hidden"
          >
            <m.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={handleOpenBag}
              aria-label={`Abrir sacolinha com ${bagCount} ${bagCount === 1 ? "item" : "itens"}, total ${formatPriceCents(bagTotalCents)}`}
              className="flex min-h-12 w-full items-center justify-between rounded-2xl bg-brand px-4 py-3 text-sm font-bold text-on-brand shadow-md"
            >
              <span className="inline-flex items-center gap-2">
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                <span>
                  Sacolinha ({bagCount} {bagCount === 1 ? "item" : "itens"})
                </span>
              </span>
              <span className="font-display text-base">
                {formatPriceCents(bagTotalCents)} · Ver
              </span>
            </m.button>
          </m.div>
        ) : null}
      </AnimatePresence>

      <ProductModal
        product={selectedProduct}
        categoryName={
          selectedProduct
            ? categoryMap.get(selectedProduct.category_id) ?? "Loja"
            : ""
        }
        onClose={() => setSelectedProduct(null)}
        onAddToBag={handleAddToBag}
      />

      <BagDrawer
        open={bagOpen}
        onClose={() => setBagOpen(false)}
        items={bag}
        removedNotices={removedNotices}
        onDismissNotices={() => setRemovedNotices([])}
        settings={settings}
        onUpdateQty={(productId, variation, qty) =>
          setBag((prev) => updateBagQuantity(prev, productId, variation, qty))
        }
        onRemoveItem={(productId, variation) =>
          setBag((prev) => removeFromBag(prev, productId, variation))
        }
        onSubmitOrder={handleSubmitOrder}
      />

      <WhatsAppPreviewModal
        open={previewState.open}
        onClose={() => setPreviewState((s) => ({ ...s, open: false }))}
        message={previewState.message}
        whatsappUrl={previewState.url}
      />
    </div>
  );
}
