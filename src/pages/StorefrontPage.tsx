import { useEffect, useMemo, useState } from "react";
import {
  Clock,
  ExternalLink,
  Lock,
  MapPin,
  Search,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";
import { formatPriceCents, type CatalogResponse, type Product } from "../../shared/contracts";
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  type WhatsAppOrderInput,
} from "../../shared/whatsapp";
import { BagDrawer } from "../components/BagDrawer";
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
  };

  const handleOpenBag = () => {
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
    // Revalidate right before building the final WhatsApp message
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
      <div className="min-h-dvh bg-canvas">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <div className="h-14 w-56 animate-pulse rounded-2xl bg-blush" />
          <div className="mt-6 h-32 animate-pulse rounded-3xl bg-blush/70" />
          <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="aspect-[4/6] animate-pulse rounded-2xl bg-blush/60"
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || !catalog) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas px-4">
        <div className="max-w-sm rounded-3xl border border-line bg-surface p-6 text-center shadow-sm">
          <img
            src="/logo.jpg"
            alt="Arretada Bijus"
            width={64}
            height={64}
            className="mx-auto h-16 w-16 rounded-2xl border border-line object-contain p-1"
          />
          <h1 className="mt-4 font-display text-xl font-semibold text-earth">
            Ops, a vitrine demorou a abrir
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            {error ?? "Tente atualizar a página em instantes."}
          </p>
          <button
            type="button"
            onClick={() => void loadCatalog()}
            className="mt-5 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-hover"
          >
            Tentar novamente
          </button>
        </div>
      </div>
    );
  }

  const { settings, categories } = catalog;

  return (
    <div className="min-h-dvh bg-canvas pb-24 md:pb-12">
      <Header
        settings={settings}
        bagCount={bagCount}
        bagTotalCents={bagTotalCents}
        onOpenBag={handleOpenBag}
      />

      <main className="mx-auto max-w-6xl px-4 pt-5 sm:px-6">
        {/* Compact boutique intro */}
        <section className="relative overflow-hidden rounded-3xl border border-line bg-surface px-5 py-5 sm:px-7 sm:py-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
                Curimatá-PI · Bijus, Makes, Acessórios & Bolsas
              </p>
              <h1 className="mt-1.5 font-display text-2xl font-semibold leading-tight text-earth sm:text-3xl">
                Muito mais que um nome, é personalidade.
              </h1>
              <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted sm:text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                  {settings.opening_hours}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setCategoryId(null);
                  setQuickChip((prev) => (prev === "under30" ? "all" : "under30"));
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold transition sm:text-sm ${
                  quickChip === "under30"
                    ? "bg-earth text-white"
                    : "bg-blush text-earth hover:bg-blush-strong"
                }`}
              >
                <Sparkles className="h-4 w-4 text-brand" aria-hidden="true" />
                <span>Achadinhos até R$ 30</span>
              </button>
            </div>
          </div>
        </section>

        {/* Search + categories + quick chips */}
        <section aria-label="Filtros da vitrine" className="mt-5 space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-sm">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar brinco, gloss, escova, bolsa..."
                aria-label="Buscar produtos"
                className="w-full rounded-2xl border border-line bg-surface py-2.5 pl-10 pr-9 text-sm text-ink outline-none transition placeholder:text-muted/80 focus:border-brand"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Limpar busca"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted hover:bg-blush hover:text-earth"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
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
                    className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "border-earth bg-earth text-white"
                        : "border-line bg-surface text-earth hover:border-brand/40 hover:bg-blush/60"
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </div>

          <nav
            aria-label="Categorias da loja"
            className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1"
          >
            <button
              type="button"
              aria-pressed={categoryId === null}
              onClick={() => setCategoryId(null)}
              className={`shrink-0 rounded-2xl px-4 py-2 text-sm font-semibold transition ${
                categoryId === null
                  ? "bg-brand text-white shadow-xs"
                  : "border border-line bg-surface text-earth hover:border-brand/40 hover:bg-blush/50"
              }`}
            >
              Todas ({catalog.products.length})
            </button>
            {categories.map((cat) => {
              const active = categoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCategoryId(cat.id)}
                  className={`shrink-0 rounded-2xl px-4 py-2 text-sm font-semibold transition ${
                    active
                      ? "bg-brand text-white shadow-xs"
                      : "border border-line bg-surface text-earth hover:border-brand/40 hover:bg-blush/50"
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </nav>
        </section>

        {/* Product grid */}
        <section aria-label="Produtos disponíveis" className="mt-5">
          <div className="mb-3 flex items-center justify-between text-xs text-muted">
            <span>
              {filteredProducts.length}{" "}
              {filteredProducts.length === 1 ? "peça encontrada" : "peças encontradas"}
            </span>
            {categoryId !== null || quickChip !== "all" || query ? (
              <button
                type="button"
                onClick={() => {
                  setCategoryId(null);
                  setQuickChip("all");
                  setQuery("");
                }}
                className="font-semibold text-brand underline-offset-2 hover:underline"
              >
                Limpar filtros
              </button>
            ) : null}
          </div>

          {filteredProducts.length === 0 ? (
            <div className="rounded-3xl border border-line bg-surface px-6 py-12 text-center">
              <p className="font-display text-lg font-semibold text-earth">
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
                className="mt-4 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-hover"
              >
                Ver todo o catálogo
              </button>
            </div>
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

      <footer className="mx-auto mt-14 max-w-6xl border-t border-line px-4 pt-8 pb-6 sm:px-6">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="space-y-1.5 text-xs text-muted">
            <p className="font-display text-base font-semibold text-earth">
              {settings.store_name}
            </p>
            <p className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
              {settings.address}
            </p>
            <p className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
              {settings.opening_hours}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <a
              href="https://www.instagram.com/arretadabijus/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-2 font-semibold text-earth transition hover:border-brand hover:bg-blush"
            >
              <ExternalLink className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
              <span>@arretadabijus</span>
            </a>

            <button
              type="button"
              onClick={onNavigateAdmin}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-canvas px-3.5 py-2 font-medium text-muted transition hover:border-earth/40 hover:text-earth"
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Área da loja</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile floating bag bar */}
      {bagCount > 0 ? (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur-md md:hidden">
          <button
            type="button"
            onClick={handleOpenBag}
            aria-label={`Abrir sacolinha com ${bagCount} ${bagCount === 1 ? "item" : "itens"}, total ${formatPriceCents(bagTotalCents)}`}
            className="flex w-full items-center justify-between rounded-2xl bg-brand px-4 py-3 text-sm font-semibold text-white shadow-md transition active:scale-[0.99]"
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
          </button>
        </div>
      ) : null}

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
