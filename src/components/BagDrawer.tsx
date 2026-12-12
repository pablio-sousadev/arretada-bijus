import { useEffect, useId, useState, type FormEvent } from "react";
import {
  AlertTriangle,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
} from "lucide-react";
import { formatPriceCents, type StoreSettings } from "../../shared/contracts";
import type { WhatsAppOrderInput } from "../../shared/whatsapp";
import { getBagTotalCents, type BagItem } from "../lib/bag";
import { ModalDialog } from "./ModalDialog";

interface BagDrawerProps {
  open: boolean;
  onClose: () => void;
  items: BagItem[];
  removedNotices: string[];
  onDismissNotices: () => void;
  settings: StoreSettings;
  onUpdateQty: (productId: string, variation: string | null, qty: number) => void;
  onRemoveItem: (productId: string, variation: string | null) => void;
  onSubmitOrder: (input: WhatsAppOrderInput) => void;
}

export function BagDrawer({
  open,
  onClose,
  items,
  removedNotices,
  onDismissNotices,
  settings,
  onUpdateQty,
  onRemoveItem,
  onSubmitOrder,
}: BagDrawerProps) {
  const titleId = useId();
  const [customerName, setCustomerName] = useState("");
  const [deliveryType, setDeliveryType] = useState<"pickup" | "delivery">("pickup");
  const [address, setAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState(
    settings.payment_methods[0] ?? "Pix",
  );
  const [observation, setObservation] = useState("");
  const [addressError, setAddressError] = useState(false);

  useEffect(() => {
    if (!settings.payment_methods.includes(paymentMethod)) {
      setPaymentMethod(settings.payment_methods[0] ?? "Pix");
    }
  }, [settings.payment_methods, paymentMethod]);

  const totalCents = getBagTotalCents(items);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (items.length === 0) return;
    if (deliveryType === "delivery" && !address.trim()) {
      setAddressError(true);
      return;
    }
    setAddressError(false);

    onSubmitOrder({
      customerName: customerName.trim() || null,
      deliveryType,
      address: deliveryType === "delivery" ? address.trim() : null,
      paymentMethod,
      items: items.map((item) => ({
        name: item.name,
        variation: item.variation,
        quantity: item.quantity,
        priceCents: item.priceCents,
      })),
      deliveryNote: settings.delivery_note,
      observation: observation.trim() || null,
      storeAddress: settings.address,
    });
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      titleId={titleId}
      title="Sua sacolinha"
      subtitle={
        items.length > 0
          ? `${items.reduce((s, i) => s + i.quantity, 0)} ${items.reduce((s, i) => s + i.quantity, 0) === 1 ? "peça" : "peças"} · ${formatPriceCents(totalCents)}`
          : "Escolha seus mimos na vitrine"
      }
      variant="drawer"
    >
      <div className="space-y-5">
        {removedNotices.length > 0 ? (
          <div
            role="status"
            className="rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <div className="flex-1">
                <p className="font-semibold">
                  Alguns itens saíram da sacolinha porque esgotaram:
                </p>
                <p className="mt-1">{removedNotices.join(", ")}</p>
              </div>
              <button
                type="button"
                onClick={onDismissNotices}
                className="font-semibold underline"
              >
                OK
              </button>
            </div>
          </div>
        ) : null}

        {items.length === 0 ? (
          <div className="py-10 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blush text-brand">
              <ShoppingBag className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="mt-3 font-display text-lg font-semibold text-earth">
              Sua sacolinha está vazia
            </p>
            <p className="mt-1 text-sm text-muted">
              Adicione bijus, makes, acessórios ou bolsas para montar seu pedido no WhatsApp.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-hover"
            >
              Ver vitrine
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <ul className="divide-y divide-line rounded-2xl border border-line bg-canvas/70">
              {items.map((item) => (
                <li
                  key={`${item.productId}::${item.variation ?? ""}`}
                  className="flex items-center gap-3 p-3"
                >
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    width={64}
                    height={64}
                    className="h-16 w-16 shrink-0 rounded-xl border border-line object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">
                      {item.name}
                    </p>
                    {item.variation ? (
                      <p className="text-xs text-muted">Opção: {item.variation}</p>
                    ) : null}
                    <p className="mt-1 text-sm font-semibold text-earth">
                      {formatPriceCents(item.priceCents * item.quantity)}
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.productId, item.variation)}
                      aria-label={`Remover ${item.name}`}
                      className="p-1 text-muted transition hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <div className="inline-flex items-center rounded-lg border border-line bg-surface">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateQty(item.productId, item.variation, item.quantity - 1)
                        }
                        aria-label={`Diminuir quantidade de ${item.name}`}
                        className="flex h-7 w-7 items-center justify-center text-earth hover:bg-blush"
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <span className="min-w-6 text-center text-xs font-semibold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateQty(item.productId, item.variation, item.quantity + 1)
                        }
                        aria-label={`Aumentar quantidade de ${item.name}`}
                        className="flex h-7 w-7 items-center justify-center text-earth hover:bg-blush"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <div className="space-y-3">
              <div>
                <label
                  htmlFor="bag-customer-name"
                  className="block text-xs font-semibold text-earth"
                >
                  Seu nome (opcional)
                </label>
                <input
                  id="bag-customer-name"
                  type="text"
                  autoComplete="name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ex.: Maria Clara"
                  className="mt-1 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-brand"
                />
              </div>

              <fieldset className="space-y-2">
                <legend className="text-xs font-semibold text-earth">
                  Como prefere receber?
                </legend>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    aria-pressed={deliveryType === "pickup"}
                    onClick={() => {
                      setDeliveryType("pickup");
                      setAddressError(false);
                    }}
                    className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition ${
                      deliveryType === "pickup"
                        ? "border-brand bg-blush/80 text-earth"
                        : "border-line bg-canvas text-muted hover:border-brand/40"
                    }`}
                  >
                    <Store className="h-4 w-4 text-brand" aria-hidden="true" />
                    <span className="text-xs font-semibold text-ink">
                      Retirar na loja
                    </span>
                    <span className="text-[11px] text-muted">Grátis</span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={deliveryType === "delivery"}
                    onClick={() => setDeliveryType("delivery")}
                    className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition ${
                      deliveryType === "delivery"
                        ? "border-brand bg-blush/80 text-earth"
                        : "border-line bg-canvas text-muted hover:border-brand/40"
                    }`}
                  >
                    <Truck className="h-4 w-4 text-brand" aria-hidden="true" />
                    <span className="text-xs font-semibold text-ink">
                      Entrega em Curimatá
                    </span>
                    <span className="text-[11px] text-muted">Combinar no WhatsApp</span>
                  </button>
                </div>

                {deliveryType === "pickup" ? (
                  <p className="flex items-start gap-1.5 rounded-xl bg-blush/50 px-3 py-2 text-xs text-earth">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
                    <span>
                      {settings.address} ({settings.opening_hours})
                    </span>
                  </p>
                ) : (
                  <div>
                    <label
                      htmlFor="bag-delivery-address"
                      className="block text-xs font-semibold text-earth"
                    >
                      Endereço, bairro e ponto de referência *
                    </label>
                    <p id="bag-delivery-hint" className="mt-0.5 text-[11px] text-muted">
                      {settings.delivery_note}
                    </p>
                    <input
                      id="bag-delivery-address"
                      type="text"
                      required
                      autoComplete="street-address"
                      aria-describedby="bag-delivery-hint"
                      aria-invalid={addressError ? "true" : "false"}
                      value={address}
                      onChange={(e) => {
                        setAddress(e.target.value);
                        if (addressError && e.target.value.trim()) {
                          setAddressError(false);
                        }
                      }}
                      placeholder="Ex.: Centro, Rua X, perto da praça"
                      className="mt-1 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-brand"
                    />
                    {addressError ? (
                      <p role="alert" className="mt-1 text-xs font-medium text-red-700">
                        Informe o endereço ou ponto de referência para entrega.
                      </p>
                    ) : null}
                  </div>
                )}
              </fieldset>

              <fieldset className="space-y-2">
                <legend className="text-xs font-semibold text-earth">
                  Forma de pagamento
                </legend>
                <div className="flex flex-wrap gap-2">
                  {settings.payment_methods.map((method) => {
                    const active = paymentMethod === method;
                    return (
                      <button
                        key={method}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setPaymentMethod(method)}
                        className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                          active
                            ? "border-brand bg-brand text-white"
                            : "border-line bg-canvas text-ink hover:border-brand/50"
                        }`}
                      >
                        {method}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div>
                <label
                  htmlFor="bag-observation"
                  className="block text-xs font-semibold text-earth"
                >
                  Observação (opcional)
                </label>
                <input
                  id="bag-observation"
                  type="text"
                  value={observation}
                  onChange={(e) => setObservation(e.target.value)}
                  placeholder="Ex.: Embrulhar para presente"
                  className="mt-1 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-brand"
                />
              </div>
            </div>

            <div className="border-t border-line pt-4">
              <div className="mb-3 flex items-baseline justify-between">
                <span className="text-sm font-medium text-muted">
                  Subtotal dos itens
                </span>
                <span className="font-display text-2xl font-semibold text-earth">
                  {formatPriceCents(totalCents)}
                </span>
              </div>

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-whatsapp px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-whatsapp-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-whatsapp"
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
                <span>Enviar pedido no WhatsApp</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </ModalDialog>
  );
}
