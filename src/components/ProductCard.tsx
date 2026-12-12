import { useState } from "react";
import { Check, Plus, SlidersHorizontal } from "lucide-react";
import { m } from "motion/react";
import type { Product } from "../../shared/contracts";
import { formatPriceCents } from "../../shared/format";
import { formatTagLabel } from "../lib/bag";

interface ProductCardProps {
  product: Product;
  categoryName: string;
  index: number;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

const EASE_QUINT: [number, number, number, number] = [0.22, 1, 0.36, 1];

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
    <m.article
      layout="position"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.34,
        delay: Math.min(index * 0.035, 0.24),
        ease: EASE_QUINT,
      }}
      whileHover={{ y: -4 }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_6px_22px_-14px_oklch(0.45_0.16_350/0.32)] transition-shadow duration-300 hover:border-brand/45 hover:shadow-[0_14px_30px_-14px_oklch(0.52_0.22_350/0.38)]"
    >
      {/* Single generous interactive region covering image + title + option hint */}
      <button
        type="button"
        onClick={() => onSelectProduct(product)}
        className="flex flex-1 flex-col text-left"
      >
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-blush/65">
          <img
            src={product.image_url}
            alt={product.name}
            width={400}
            height={500}
            {...(isPriorityLcp
              ? { fetchPriority: "high" as const }
              : { loading: "lazy" as const })}
            decoding="async"
            className="h-full w-full object-cover object-center transition duration-500 ease-out group-hover:scale-105"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-earth/18 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          />

          {product.tags.length > 0 ? (
            <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
              {product.tags.slice(0, 2).map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-brand/20 bg-surface px-2.5 py-0.5 text-[11px] font-bold text-earth shadow-xs"
                >
                  {formatTagLabel(tag)}
                </span>
              ))}
            </div>
          ) : null}
        </div>

        <div className="flex flex-1 flex-col px-3.5 pt-3.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-brand">
            {categoryName}
          </span>

          <h3 className="mt-1 line-clamp-2 text-sm font-bold leading-snug text-ink transition-colors duration-200 group-hover:text-brand sm:text-[15px]">
            {product.name}
          </h3>

          {hasVariations ? (
            <p className="mt-1 truncate text-xs text-muted">
              {product.variations.length === 1
                ? `Opção: ${product.variations[0]}`
                : `${product.variations.length} opções: ${product.variations.slice(0, 2).join(", ")}${product.variations.length > 2 ? "..." : ""}`}
            </p>
          ) : null}
        </div>
      </button>

      <div className="px-3.5 pb-3.5 pt-2.5">
        <p className="font-display text-lg font-bold text-earth sm:text-xl">
          {formatPriceCents(product.price_cents)}
        </p>

        {hasVariations ? (
          <m.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => onSelectProduct(product)}
            className="mt-2.5 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-brand/35 bg-blush/85 px-3 py-2 text-xs font-bold text-earth transition-colors duration-200 hover:border-brand hover:bg-brand hover:text-on-brand sm:text-sm"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Escolher opção</span>
          </m.button>
        ) : (
          <m.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={handleQuickAdd}
            className={`mt-2.5 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold shadow-xs transition-colors duration-200 sm:text-sm ${
              justAdded
                ? "bg-whatsapp text-on-brand"
                : "bg-brand text-on-brand hover:bg-brand-hover"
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
          </m.button>
        )}
      </div>
    </m.article>
  );
}
