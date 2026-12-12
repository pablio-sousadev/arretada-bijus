import { useEffect, useMemo, useState } from "react";
import {
  ExternalLink,
  LogOut,
  Package,
  Pencil,
  Plus,
  Search,
  Settings,
  Trash2,
} from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import type {
  Category,
  CreateProductInput,
  Product,
  StoreSettings,
} from "../../../shared/contracts";
import { formatPriceCents } from "../../../shared/format";
import {
  adminLogout,
  ApiError,
  createAdminProduct,
  deleteAdminProduct,
  fetchAdminMe,
  fetchAdminProducts,
  fetchCatalog,
  patchProductAvailability,
  updateAdminProduct,
} from "../../lib/api";
import { AdminLoginPage } from "./AdminLoginPage";
import { ProductFormModal } from "./ProductFormModal";
import { StoreSettingsForm } from "./StoreSettingsForm";

interface AdminDashboardPageProps {
  onBackToStore: () => void;
}

const EASE_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function AdminDashboardPage({ onBackToStore }: AdminDashboardPageProps) {
  const [authStatus, setAuthStatus] = useState<"checking" | "guest" | "auth">(
    "checking",
  );
  const [adminEmail, setAdminEmail] = useState<string>("");

  const [tab, setTab] = useState<"products" | "settings">("products");
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "available" | "soldout"
  >("all");
  const [categoryFilter, setCategoryFilter] = useState<number | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const loadDashboardData = async () => {
    setLoadingData(true);
    setError(null);
    try {
      const [prodRes, catRes] = await Promise.all([
        fetchAdminProducts(),
        fetchCatalog(),
      ]);
      setProducts(prodRes.products);
      setCategories(catRes.categories);
      setSettings(catRes.settings);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setAuthStatus("guest");
        return;
      }
      setError(
        err instanceof Error ? err.message : "Erro ao carregar dados do painel.",
      );
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchAdminMe()
      .then((res) => {
        if (!active) return;
        setAdminEmail(res.admin.email);
        setAuthStatus("auth");
        void loadDashboardData();
      })
      .catch(() => {
        if (!active) return;
        setAuthStatus("guest");
      });
    return () => {
      active = false;
    };
  }, []);

  const categoryMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const cat of categories) map.set(cat.id, cat.name);
    return map;
  }, [categories]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (statusFilter === "available" && !p.is_available) return false;
      if (statusFilter === "soldout" && p.is_available) return false;
      if (categoryFilter !== null && p.category_id !== categoryFilter) {
        return false;
      }
      if (q && !p.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [products, search, statusFilter, categoryFilter]);

  const handleToggleAvailability = async (product: Product) => {
    setTogglingId(product.id);
    setError(null);
    const nextValue = !product.is_available;
    setProducts((prev) =>
      prev.map((p) =>
        p.id === product.id ? { ...p, is_available: nextValue } : p,
      ),
    );
    try {
      const res = await patchProductAvailability(product.id, nextValue);
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? res.product : p)),
      );
    } catch (err) {
      setProducts((prev) =>
        prev.map((p) =>
          p.id === product.id
            ? { ...p, is_available: product.is_available }
            : p,
        ),
      );
      setError(
        err instanceof Error ? err.message : "Não foi possível atualizar status.",
      );
    } finally {
      setTogglingId(null);
    }
  };

  const handleSaveProduct = async (
    payload: CreateProductInput,
    editingId: string | null,
  ) => {
    if (editingId) {
      const res = await updateAdminProduct(editingId, payload);
      setProducts((prev) =>
        prev.map((p) => (p.id === editingId ? res.product : p)),
      );
    } else {
      const res = await createAdminProduct(payload);
      setProducts((prev) => [res.product, ...prev]);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    setError(null);
    try {
      await deleteAdminProduct(id);
      setProducts((prev) => prev.filter((p) => p.id !== id));
      setConfirmDeleteId(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Não foi possível excluir a peça.",
      );
    }
  };

  const handleLogout = async () => {
    await adminLogout().catch(() => null);
    setAuthStatus("guest");
    setAdminEmail("");
  };

  if (authStatus === "checking") {
    return (
      <main className="flex min-h-dvh items-center justify-center text-sm text-muted">
        Verificando acesso ao painel...
      </main>
    );
  }

  if (authStatus === "guest") {
    return (
      <AdminLoginPage
        onSuccess={(email) => {
          setAdminEmail(email);
          setAuthStatus("auth");
          void loadDashboardData();
        }}
        onBackToStore={onBackToStore}
      />
    );
  }

  const availableCount = products.filter((p) => p.is_available).length;

  return (
    <div className="min-h-dvh pb-12">
      <header className="sticky top-0 z-20 border-b border-line bg-surface/94 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src="/logo.jpg"
              alt="Logo Arretada Bijus"
              width={40}
              height={40}
              className="h-10 w-10 shrink-0 rounded-xl border border-brand/25 bg-surface object-contain p-0.5"
            />
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold text-earth sm:text-lg">
                Painel Arretada
              </h1>
              <p className="truncate text-xs text-muted">{adminEmail}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBackToStore}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line bg-blush/60 px-3.5 py-2 text-xs font-bold text-earth transition hover:border-brand hover:bg-blush-strong"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Ver loja</span>
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 py-2 text-xs font-bold text-muted transition hover:border-danger-line hover:text-danger-ink"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sair</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 pt-5 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-2xl border border-line bg-surface p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setTab("products")}
              className={`relative inline-flex min-h-11 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-colors sm:text-sm ${
                tab === "products"
                  ? "text-on-brand"
                  : "text-earth hover:bg-blush/60"
              }`}
            >
              {tab === "products" ? (
                <m.span
                  layoutId="admin-tab-pill"
                  transition={{ duration: 0.22, ease: EASE_EXPO }}
                  className="absolute inset-0 rounded-xl bg-brand"
                />
              ) : null}
              <Package className="relative z-10 h-4 w-4" aria-hidden="true" />
              <span className="relative z-10">
                Produtos ({availableCount}/{products.length})
              </span>
            </button>

            <button
              type="button"
              onClick={() => setTab("settings")}
              className={`relative inline-flex min-h-11 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-colors sm:text-sm ${
                tab === "settings"
                  ? "text-on-brand"
                  : "text-earth hover:bg-blush/60"
              }`}
            >
              {tab === "settings" ? (
                <m.span
                  layoutId="admin-tab-pill"
                  transition={{ duration: 0.22, ease: EASE_EXPO }}
                  className="absolute inset-0 rounded-xl bg-brand"
                />
              ) : null}
              <Settings className="relative z-10 h-4 w-4" aria-hidden="true" />
              <span className="relative z-10">Configurações</span>
            </button>
          </div>

          {tab === "products" ? (
            <m.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                setEditingProduct(null);
                setModalOpen(true);
              }}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-brand px-4 py-2.5 text-xs font-bold text-on-brand shadow-xs transition hover:bg-brand-hover sm:text-sm"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Novo produto</span>
            </m.button>
          ) : null}
        </div>

        {error ? (
          <p
            role="alert"
            className="mt-4 rounded-2xl border border-danger-line bg-danger-soft px-4 py-3 text-xs font-semibold text-danger-ink"
          >
            {error}
          </p>
        ) : null}

        {loadingData ? (
          <div className="mt-6 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-20 animate-pulse rounded-2xl bg-surface/80"
              />
            ))}
          </div>
        ) : tab === "settings" && settings ? (
          <m.div
            key="settings-panel"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: EASE_EXPO }}
            className="mt-5"
          >
            <StoreSettingsForm
              settings={settings}
              onUpdated={(next) => setSettings(next)}
            />
          </m.div>
        ) : (
          <m.div
            key="products-panel"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: EASE_EXPO }}
            className="mt-5 space-y-4"
          >
            <h2 className="visually-hidden">Lista de produtos cadastrados</h2>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar peça no painel..."
                  aria-label="Buscar peça no painel"
                  className="min-h-11 w-full rounded-xl border border-line bg-surface py-2.5 pl-10 pr-3 text-sm text-ink focus:border-brand"
                />
              </div>

              <div className="flex gap-2">
                <select
                  aria-label="Filtrar por categoria"
                  value={categoryFilter ?? ""}
                  onChange={(e) =>
                    setCategoryFilter(
                      e.target.value ? Number(e.target.value) : null,
                    )
                  }
                  className="min-h-11 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-bold text-earth focus:border-brand"
                >
                  <option value="">Todas categorias</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filtrar por disponibilidade"
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(
                      e.target.value as "all" | "available" | "soldout",
                    )
                  }
                  className="min-h-11 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-bold text-earth focus:border-brand"
                >
                  <option value="all">Todos status</option>
                  <option value="available">Disponíveis</option>
                  <option value="soldout">Esgotados</option>
                </select>
              </div>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="rounded-3xl border border-line bg-surface px-6 py-10 text-center">
                <p className="text-base font-bold text-earth">
                  Nenhum produto nessa lista
                </p>
                <p className="mt-1 text-xs text-muted">
                  Ajuste o filtro ou cadastre uma nova peça acima.
                </p>
              </div>
            ) : (
              <ul className="space-y-2.5">
                <AnimatePresence initial={false}>
                  {filteredProducts.map((product) => {
                    const isConfirming = confirmDeleteId === product.id;
                    return (
                      <m.li
                        key={product.id}
                        layout="position"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: product.is_available ? 1 : 0.78, y: 0 }}
                        exit={{ opacity: 0, scale: 0.97 }}
                        transition={{ duration: 0.2, ease: EASE_EXPO }}
                        className="rounded-2xl border border-line bg-surface p-3.5 shadow-xs"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={product.image_url}
                            alt={product.name}
                            width={56}
                            height={56}
                            loading="lazy"
                            className="h-14 w-14 shrink-0 rounded-xl border border-line object-cover"
                          />

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold text-ink">
                              {product.name}
                            </p>
                            <p className="mt-0.5 text-xs text-muted">
                              {categoryMap.get(product.category_id) ?? "Loja"} ·{" "}
                              <strong className="font-bold text-earth">
                                {formatPriceCents(product.price_cents)}
                              </strong>
                              {product.variations.length > 0
                                ? ` · ${product.variations.length} opções`
                                : ""}
                            </p>
                          </div>

                          {/* 1-tap availability switch >= 44px height */}
                          <button
                            type="button"
                            role="switch"
                            aria-checked={product.is_available}
                            aria-label={`Disponibilidade de ${product.name}`}
                            disabled={togglingId === product.id}
                            onClick={() => void handleToggleAvailability(product)}
                            className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-3 py-2 text-xs font-bold transition-colors ${
                              product.is_available
                                ? "border-success-line bg-success-soft text-success-ink"
                                : "border-line bg-canvas text-muted"
                            }`}
                          >
                            <span
                              className={`flex h-4 w-7 items-center rounded-full p-0.5 transition-colors ${
                                product.is_available
                                  ? "justify-end bg-success"
                                  : "justify-start bg-muted/40"
                              }`}
                              aria-hidden="true"
                            >
                              <m.span
                                layout
                                transition={{ duration: 0.18, ease: EASE_EXPO }}
                                className="h-3 w-3 rounded-full bg-surface shadow-xs"
                              />
                            </span>
                            <span>
                              {product.is_available ? "Disponível" : "Esgotado"}
                            </span>
                          </button>
                        </div>

                        <div className="mt-3 flex items-center justify-end gap-2 border-t border-line/70 pt-2.5">
                          {isConfirming ? (
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-bold text-danger-ink">
                                Excluir esta peça?
                              </span>
                              <button
                                type="button"
                                onClick={() => void handleDeleteProduct(product.id)}
                                className="min-h-11 rounded-xl bg-danger px-4 py-2 font-bold text-on-brand hover:bg-danger-hover"
                              >
                                Sim, excluir
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="min-h-11 rounded-xl border border-line px-3.5 py-2 font-bold text-muted"
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingProduct(product);
                                  setModalOpen(true);
                                }}
                                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line bg-canvas px-3.5 py-2 text-xs font-bold text-earth hover:border-brand hover:bg-blush"
                              >
                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Editar</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(product.id)}
                                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line bg-canvas px-3.5 py-2 text-xs font-bold text-muted hover:border-danger-line hover:text-danger-ink"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Excluir</span>
                              </button>
                            </>
                          )}
                        </div>
                      </m.li>
                    );
                  })}
                </AnimatePresence>
              </ul>
            )}
          </m.div>
        )}
      </main>

      <ProductFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        categories={categories}
        editingProduct={editingProduct}
        onSave={handleSaveProduct}
      />
    </div>
  );
}
