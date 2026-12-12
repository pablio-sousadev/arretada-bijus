import { useEffect, useId, useState } from "react";
import { Minus, Plus, ShoppingBag } from "lucide-react";
import { formatPriceCents, type Product } from "../../shared/contracts";
import { formatTagLabel } from "../lib/bag";
import { ModalDialog } from "./ModalDialog";

interface ProductModalProps {
  product: Product | null;
  categoryName: string;
  onClose: () => void;
  onAddToBag: (product: Product, variation: string | null, quantity: number) => void;
}

export function ProductModal({
  product,
  categoryName,
  onClose,
  onAddToBag,
}: ProductModalProps) {
  const titleId = useId();
  const [selectedVariation, setSelectedVariation] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [variationError, setVariationError] = useState(false);

  useEffect(() => {
    if (!product) return;
    setQuantity(1);
    setVariationError(false);
    setSelectedVariation(
      product.variations.length === 1 ? product.variations[0] : null,
    );
  }, [product]);

  const handleConfirm = () => {
    if (!product) return;
    if (product.variations.length > 0 && !selectedVariation) {
      setVariationError(true);
      return;
    }
    onAddToBag(product, selectedVariation, quantity);
    onClose();
  };

  return (
    <ModalDialog
      open={Boolean(product)}
      onClose={onClose}
      titleId={titleId}
      title={product?.name ?? ""}
      subtitle={categoryName}
      variant="center"
    >
      {product ? (
        <div className="space-y-4">
          <div className="overflow-hidden rounded-2xl border border-line bg-blush/40">
            <img
              src={product.image_url}
              alt={product.name}
              width={600}
              height={600}
              className="max-h-72 w-full object-cover"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-display text-2xl font-semibold text-earth">
              {formatPriceCents(product.price_cents)}
            </p>
            {product.tags.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {product.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-blush px-2.5 py-1 text-xs font-semibold text-earth"
                  >
                    {formatTagLabel(tag)}
                  </span>
                ))}
              </div>
            ) : null}
          </div>

          {product.description ? (
            <p className="text-sm leading-relaxed text-muted">
              {product.description}
            </p>
          ) : null}

          {product.variations.length > 0 ? (
            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold text-earth">
                Escolha a opção *
              </legend>
              <div className="flex flex-wrap gap-2">
                {product.variations.map((option) => {
                  const active = selectedVariation === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setSelectedVariation(option);
                        setVariationError(false);
                      }}
                      className={`rounded-xl border px-3.5 py-2 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                        active
                          ? "border-brand bg-brand text-white shadow-xs"
                          : "border-line bg-canvas text-ink hover:border-brand/50 hover:bg-blush/50"
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
              {variationError ? (
                <p role="alert" className="text-xs font-medium text-red-700">
                  Selecione uma opção antes de colocar na sacolinha.
                </p>
              ) : null}
            </fieldset>
          ) : null}

          <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
            <div className="inline-flex items-center rounded-xl border border-line bg-canvas">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Diminuir quantidade"
                className="flex h-10 w-10 items-center justify-center text-earth transition hover:bg-blush"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="min-w-8 text-center text-sm font-semibold text-ink">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                aria-label="Aumentar quantidade"
                className="flex h-10 w-10 items-center justify-center text-earth transition hover:bg-blush"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleConfirm}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span>
                Adicionar · {formatPriceCents(product.price_cents * quantity)}
              </span>
            </button>
          </div>
        </div>
      ) : null}
    </ModalDialog>
  );
}
