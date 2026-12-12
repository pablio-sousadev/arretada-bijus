import { useEffect, useId, useState, type FormEvent } from "react";
import { ImagePlus, Loader2, Plus, X } from "lucide-react";
import type {
  Category,
  CreateProductInput,
  Product,
} from "../../../shared/contracts";
import { requestUploadSignature } from "../../lib/api";
import { TAG_LABELS } from "../../lib/bag";
import {
  centsToPriceInput,
  parsePriceInputToCents,
  uploadProductImage,
} from "../../lib/upload";
import { ModalDialog } from "../../components/ModalDialog";

interface ProductFormModalProps {
  open: boolean;
  onClose: () => void;
  categories: Category[];
  editingProduct: Product | null;
  onSave: (payload: CreateProductInput, editingId: string | null) => Promise<void>;
}

const AVAILABLE_TAGS = Object.entries(TAG_LABELS);

export function ProductFormModal({
  open,
  onClose,
  categories,
  editingProduct,
  onSave,
}: ProductFormModalProps) {
  const titleId = useId();
  const [name, setName] = useState("");
  const [priceText, setPriceText] = useState("");
  const [categoryId, setCategoryId] = useState<number>(categories[0]?.id ?? 1);
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("/seed/placeholder-product.jpg");
  const [imagePublicId, setImagePublicId] = useState<string | null>(null);
  const [variations, setVariations] = useState<string[]>([]);
  const [variationDraft, setVariationDraft] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [isAvailable, setIsAvailable] = useState(true);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setVariationDraft("");
    if (editingProduct) {
      setName(editingProduct.name);
      setPriceText(centsToPriceInput(editingProduct.price_cents));
      setCategoryId(editingProduct.category_id);
      setDescription(editingProduct.description ?? "");
      setImageUrl(editingProduct.image_url);
      setImagePublicId(editingProduct.image_public_id);
      setVariations(editingProduct.variations);
      setTags(editingProduct.tags);
      setIsAvailable(editingProduct.is_available);
    } else {
      setName("");
      setPriceText("");
      setCategoryId(categories[0]?.id ?? 1);
      setDescription("");
      setImageUrl("/seed/placeholder-product.jpg");
      setImagePublicId(null);
      setVariations([]);
      setTags([]);
      setIsAvailable(true);
    }
  }, [open, editingProduct, categories]);

  const handleAddVariation = () => {
    const cleaned = variationDraft.trim();
    if (!cleaned) return;
    if (!variations.includes(cleaned)) {
      setVariations((prev) => [...prev, cleaned]);
    }
    setVariationDraft("");
  };

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const uploaded = await uploadProductImage(file, requestUploadSignature);
      setImageUrl(uploaded.imageUrl);
      setImagePublicId(uploaded.imagePublicId);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro ao enviar a foto.",
      );
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    const priceCents = parsePriceInputToCents(priceText);
    if (!name.trim()) {
      setError("Informe o nome do produto.");
      return;
    }
    if (priceCents === null) {
      setError("Informe um preço válido (ex.: 15,90).");
      return;
    }
    if (!imageUrl.trim()) {
      setError("Adicione uma foto do produto.");
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          category_id: categoryId,
          name: name.trim(),
          description: description.trim() || null,
          price_cents: priceCents,
          image_url: imageUrl.trim(),
          image_public_id: imagePublicId,
          variations,
          tags,
          is_available: isAvailable,
        },
        editingProduct?.id ?? null,
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível salvar.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      titleId={titleId}
      title={editingProduct ? "Editar produto" : "Novo produto"}
      subtitle="Preencha os dados da peça para aparecer na vitrine."
      variant="center"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center gap-4 rounded-2xl border border-line bg-canvas p-3">
          <img
            src={imageUrl}
            alt="Prévia do produto"
            width={80}
            height={80}
            className="h-20 w-20 shrink-0 rounded-xl border border-line bg-surface object-cover"
          />
          <div className="min-w-0 flex-1 space-y-2">
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-blush px-4 py-2 text-xs font-bold text-earth transition hover:bg-blush-strong">
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin text-brand" aria-hidden="true" />
              ) : (
                <ImagePlus className="h-4 w-4 text-brand" aria-hidden="true" />
              )}
              <span>{uploading ? "Enviando foto..." : "Escolher foto do celular"}</span>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                disabled={uploading}
                onChange={(e) => void handleFileChange(e.target.files?.[0])}
              />
            </label>
            <p className="truncate text-xs text-muted">
              JPG, PNG ou WebP até 8 MB
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label
              htmlFor="prod-name"
              className="block text-xs font-bold text-earth"
            >
              Nome do produto *
            </label>
            <input
              id="prod-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Bracelete Aço Inox Dourado"
              className="mt-1 min-h-11 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:bg-surface"
            />
          </div>

          <div>
            <label
              htmlFor="prod-price"
              className="block text-xs font-bold text-earth"
            >
              Preço (R$) *
            </label>
            <input
              id="prod-price"
              type="text"
              inputMode="decimal"
              required
              value={priceText}
              onChange={(e) => setPriceText(e.target.value)}
              placeholder="15,90"
              className="mt-1 min-h-11 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:bg-surface"
            />
          </div>

          <div>
            <label
              htmlFor="prod-category"
              className="block text-xs font-bold text-earth"
            >
              Categoria *
            </label>
            <select
              id="prod-category"
              value={categoryId}
              onChange={(e) => setCategoryId(Number(e.target.value))}
              className="mt-1 min-h-11 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:bg-surface"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="prod-desc"
            className="block text-xs font-bold text-earth"
          >
            Descrição curta (opcional)
          </label>
          <textarea
            id="prod-desc"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ex.: Hipoalergênico, leve e ideal para festas."
            className="mt-1 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:bg-surface"
          />
        </div>

        <div>
          <label
            htmlFor="prod-variation-input"
            className="block text-xs font-bold text-earth"
          >
            Cores ou variações (opcional)
          </label>
          <div className="mt-1 flex gap-2">
            <input
              id="prod-variation-input"
              type="text"
              value={variationDraft}
              onChange={(e) => setVariationDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddVariation();
                }
              }}
              placeholder="Ex.: Dourado, Prateado, Marrom..."
              className="min-h-11 flex-1 rounded-xl border border-line bg-canvas px-3.5 py-2 text-sm text-ink focus:border-brand focus:bg-surface"
            />
            <button
              type="button"
              onClick={handleAddVariation}
              className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-brand/30 bg-blush px-3.5 py-2 text-xs font-bold text-earth hover:bg-blush-strong"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Adicionar</span>
            </button>
          </div>
          {variations.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-2">
              {variations.map((v) => (
                <span
                  key={v}
                  className="inline-flex min-h-11 items-center gap-1 rounded-full bg-blush pl-3.5 pr-1 text-xs font-bold text-earth"
                >
                  <span>{v}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setVariations((prev) => prev.filter((item) => item !== v))
                    }
                    aria-label={`Remover opção ${v}`}
                    className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-brand/15"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
          ) : null}
        </div>

        <fieldset className="space-y-2">
          <legend className="text-xs font-bold text-earth">
            Selos de destaque
          </legend>
          <div className="flex flex-wrap gap-2">
            {AVAILABLE_TAGS.map(([slug, label]) => {
              const checked = tags.includes(slug);
              return (
                <label
                  key={slug}
                  className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                    checked
                      ? "border-brand bg-brand text-on-brand"
                      : "border-line bg-canvas text-ink"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setTags((prev) =>
                        prev.includes(slug)
                          ? prev.filter((t) => t !== slug)
                          : [...prev, slug],
                      )
                    }
                    className="sr-only"
                  />
                  <span>{label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <label className="flex min-h-11 cursor-pointer items-center justify-between rounded-2xl border border-line bg-canvas px-4 py-3">
          <div>
            <p className="text-sm font-bold text-earth">Disponível na vitrine</p>
            <p className="text-xs text-muted">
              Desmarque se a peça acabou no balcão.
            </p>
          </div>
          <input
            type="checkbox"
            checked={isAvailable}
            onChange={(e) => setIsAvailable(e.target.checked)}
            className="h-5 w-5 accent-brand"
          />
        </label>

        {error ? (
          <p
            role="alert"
            className="rounded-xl border border-danger-line bg-danger-soft px-3.5 py-2.5 text-xs font-semibold text-danger-ink"
          >
            {error}
          </p>
        ) : null}

        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-xl border border-line bg-canvas px-4 py-2.5 text-sm font-bold text-muted hover:text-earth"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving || uploading}
            className="min-h-11 rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-on-brand transition hover:bg-brand-hover disabled:opacity-60"
          >
            {saving ? "Salvando..." : editingProduct ? "Salvar alterações" : "Cadastrar peça"}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
