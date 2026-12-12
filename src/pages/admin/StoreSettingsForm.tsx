import { useState, type FormEvent } from "react";
import { Check, Plus, Save, X } from "lucide-react";
import type { StoreSettings } from "../../../shared/contracts";
import { normalizeWhatsAppNumber } from "../../../shared/whatsapp";
import { updateStoreSettings } from "../../lib/api";

interface StoreSettingsFormProps {
  settings: StoreSettings;
  onUpdated: (next: StoreSettings) => void;
}

export function StoreSettingsForm({
  settings,
  onUpdated,
}: StoreSettingsFormProps) {
  const [storeName, setStoreName] = useState(settings.store_name);
  const [whatsappNumber, setWhatsappNumber] = useState(
    settings.whatsapp_number ?? "",
  );
  const [promoBanner, setPromoBanner] = useState(settings.promo_banner ?? "");
  const [promoBannerActive, setPromoBannerActive] = useState(
    settings.promo_banner_active,
  );
  const [address, setAddress] = useState(settings.address);
  const [openingHours, setOpeningHours] = useState(settings.opening_hours);
  const [deliveryNote, setDeliveryNote] = useState(settings.delivery_note);
  const [paymentMethods, setPaymentMethods] = useState<string[]>(
    settings.payment_methods,
  );
  const [paymentDraft, setPaymentDraft] = useState("");

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const normalizedPhone = normalizeWhatsAppNumber(whatsappNumber);

  const handleAddPayment = () => {
    const cleaned = paymentDraft.trim();
    if (!cleaned) return;
    if (!paymentMethods.includes(cleaned)) {
      setPaymentMethods((prev) => [...prev, cleaned]);
    }
    setPaymentDraft("");
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSaved(false);

    if (paymentMethods.length === 0) {
      setError("Mantenha pelo menos uma forma de pagamento.");
      return;
    }

    setSaving(true);
    try {
      const res = await updateStoreSettings({
        store_name: storeName.trim(),
        whatsapp_number: whatsappNumber.trim() || null,
        promo_banner: promoBanner.trim() || null,
        promo_banner_active: promoBannerActive,
        address: address.trim(),
        opening_hours: openingHours.trim(),
        delivery_note: deliveryNote.trim(),
        payment_methods: paymentMethods,
      });
      onUpdated(res.settings);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível salvar as configurações.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-3xl border border-line bg-surface p-5 sm:p-6"
    >
      <div>
        <h2 className="text-lg font-bold text-earth">
          Configurações da loja
        </h2>
        <p className="mt-0.5 text-xs text-muted">
          Tudo o que mudar aqui atualiza imediatamente a vitrine e o pedido do WhatsApp.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="set-name"
            className="block text-xs font-bold text-earth"
          >
            Nome da loja
          </label>
          <input
            id="set-name"
            type="text"
            required
            value={storeName}
            onChange={(e) => setStoreName(e.target.value)}
            className="mt-1 min-h-11 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:bg-surface"
          />
        </div>

        <div>
          <label
            htmlFor="set-whatsapp"
            className="block text-xs font-bold text-earth"
          >
            WhatsApp oficial (com DDD)
          </label>
          <p className="mt-0.5 text-xs text-muted">
            {normalizedPhone
              ? `Link ativo: wa.me/${normalizedPhone}`
              : "Vazio = modo prévia (exibe a mensagem sem redirecionar)"}
          </p>
          <input
            id="set-whatsapp"
            type="tel"
            value={whatsappNumber}
            onChange={(e) => setWhatsappNumber(e.target.value)}
            placeholder="(89) 99999-0000"
            className="mt-1 min-h-11 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:bg-surface"
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="set-address"
            className="block text-xs font-bold text-earth"
          >
            Endereço físico
          </label>
          <input
            id="set-address"
            type="text"
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="mt-1 min-h-11 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:bg-surface"
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="set-hours"
            className="block text-xs font-bold text-earth"
          >
            Horário de funcionamento
          </label>
          <input
            id="set-hours"
            type="text"
            required
            value={openingHours}
            onChange={(e) => setOpeningHours(e.target.value)}
            className="mt-1 min-h-11 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:bg-surface"
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="set-delivery"
            className="block text-xs font-bold text-earth"
          >
            Regra / aviso de entrega em Curimatá
          </label>
          <input
            id="set-delivery"
            type="text"
            required
            value={deliveryNote}
            onChange={(e) => setDeliveryNote(e.target.value)}
            className="mt-1 min-h-11 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:bg-surface"
          />
        </div>
      </div>

      <div className="space-y-2.5 rounded-2xl border border-line bg-canvas p-4">
        <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-earth">
              Faixa de aviso no topo da vitrine
            </p>
            <p className="text-xs text-muted">
              Ideal para avisar novidades, formaturas ou promoções da semana.
            </p>
          </div>
          <input
            type="checkbox"
            checked={promoBannerActive}
            onChange={(e) => setPromoBannerActive(e.target.checked)}
            className="h-5 w-5 accent-brand"
          />
        </label>
        <input
          type="text"
          aria-label="Texto do aviso no topo"
          value={promoBanner}
          onChange={(e) => setPromoBanner(e.target.value)}
          placeholder="Ex.: Novidades para as festas de Curimatá!"
          className="min-h-11 w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-brand"
        />
      </div>

      <div>
        <label
          htmlFor="set-payment-input"
          className="block text-xs font-bold text-earth"
        >
          Formas de pagamento aceitas
        </label>
        <div className="mt-1 flex gap-2">
          <input
            id="set-payment-input"
            type="text"
            value={paymentDraft}
            onChange={(e) => setPaymentDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddPayment();
              }
            }}
            placeholder="Ex.: Pix, Cartão, Dinheiro..."
            className="min-h-11 flex-1 rounded-xl border border-line bg-canvas px-3.5 py-2 text-sm text-ink focus:border-brand focus:bg-surface"
          />
          <button
            type="button"
            onClick={handleAddPayment}
            className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-brand/30 bg-blush px-3.5 py-2 text-xs font-bold text-earth hover:bg-blush-strong"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Adicionar</span>
          </button>
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {paymentMethods.map((method) => (
            <span
              key={method}
              className="inline-flex min-h-11 items-center gap-1 rounded-full bg-blush pl-3.5 pr-1 text-xs font-bold text-earth"
            >
              <span>{method}</span>
              <button
                type="button"
                onClick={() =>
                  setPaymentMethods((prev) => prev.filter((m) => m !== method))
                }
                aria-label={`Remover forma de pagamento ${method}`}
                className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-brand/15"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-xl border border-danger-line bg-danger-soft px-3.5 py-2.5 text-xs font-semibold text-danger-ink"
        >
          {error}
        </p>
      ) : null}

      <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
        {saved ? (
          <span
            role="status"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-success-ink"
          >
            <Check className="h-4 w-4 text-success" aria-hidden="true" />
            Configurações salvas!
          </span>
        ) : (
          <span />
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-on-brand transition hover:bg-brand-hover disabled:opacity-60"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>{saving ? "Salvando..." : "Salvar configurações"}</span>
        </button>
      </div>
    </form>
  );
}
