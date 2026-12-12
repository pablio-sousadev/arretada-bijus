import { useState } from "react";
import { Check, Plus, SlidersHorizontal } from "lucide-react";
import { formatPriceCents, type Product } from "../../shared/contracts";
import { formatTagLabel } from "../lib/bag";

interface ProductCardProps {
  product: Product;
  categoryName: string;
  index: number;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

export function ProductCard({
  product,
  categoryName,
  index,
  onSelectProduct,
  onQuickAdd,
}: ProductCardProps) {
  const [justAdded, setJustAdded] = useState(false);
  const hasVariations = product.variations.length > 0;
  const isPriorityLcp = index < 2;

  const handleQuickAdd = () => {
    onQuickAdd(product);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-line/90 bg-surface transition hover:border-brand/35 hover:shadow-md">
      <button
        type="button"
        onClick={() => onSelectProduct(product)}
        className="relative aspect-[4/5] w-full overflow-hidden bg-blush/50 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <img
          src={product.image_url}
          alt={product.name}
          width={400}
          height={500}
          {...(isPriorityLcp
            ? { fetchPriority: "high" as const }
            : { loading: "lazy" as const })}
          decoding="async"
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
        />

        {product.tags.length > 0 ? (
          <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
            {product.tags.slice(0, 2).map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-surface/92 px-2.5 py-0.5 text-[11px] font-semibold text-earth shadow-xs backdrop-blur-xs"
              >
                {formatTagLabel(tag)}
              </span>
            ))}
          </div>
        ) : null}
      </button>

      <div className="flex flex-1 flex-col p-3.5">
        <span className="text-[11px] font-medium uppercase tracking-wider text-earth-soft">
          {categoryName}
        </span>

        <button
          type="button"
          onClick={() => onSelectProduct(product)}
          className="mt-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-ink transition group-hover:text-brand sm:text-[15px]">
            {product.name}
          </h3>
        </button>

        {hasVariations ? (
          <p className="mt-1 truncate text-xs text-muted">
            {product.variations.length === 1
              ? `Opção: ${product.variations[0]}`
              : `${product.variations.length} opções: ${product.variations.slice(0, 2).join(", ")}${product.variations.length > 2 ? "..." : ""}`}
          </p>
        ) : null}

        <div className="mt-auto pt-3">
          <p className="font-display text-lg font-semibold text-earth sm:text-xl">
            {formatPriceCents(product.price_cents)}
          </p>

          {hasVariations ? (
            <button
              type="button"
              onClick={() => onSelectProduct(product)}
              className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-brand/30 bg-blush/65 px-3 py-2 text-xs font-semibold text-earth transition hover:border-brand hover:bg-brand hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:text-sm"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Escolher opção</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleQuickAdd}
              className={`mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:text-sm ${
                justAdded
                  ? "bg-whatsapp text-white"
                  : "bg-brand text-white hover:bg-brand-hover"
              }`}
            >
              {justAdded ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Na sacolinha</span>
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sacolinha</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
