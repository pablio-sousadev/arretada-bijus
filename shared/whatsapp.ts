import { formatPriceCents } from "./contracts";

export interface WhatsAppOrderItem {
  name: string;
  variation?: string | null;
  quantity: number;
  priceCents: number;
}

export interface WhatsAppOrderInput {
  customerName?: string | null;
  deliveryType: "pickup" | "delivery";
  address?: string | null;
  paymentMethod: string;
  items: WhatsAppOrderItem[];
  deliveryNote?: string | null;
  observation?: string | null;
  storeAddress?: string | null;
}

/** Normaliza número brasileiro: 10–11 dígitos ganham `55`; 12–13 começando com `55` são mantidos. */
export function normalizeWhatsAppNumber(raw: string | null | undefined): string | null {
  const digits = (raw ?? "").replace(/\D/g, "");
  if (digits.length >= 10 && digits.length <= 11) return `55${digits}`;
  if (digits.length >= 12 && digits.length <= 13 && digits.startsWith("55")) return digits;
  return null;
}

export function buildWhatsAppOrderMessage(input: WhatsAppOrderInput): string {
  const lines: string[] = [];
  const name = input.customerName?.trim();
  lines.push(name ? `Olá! Sou ${name} e quero fazer um pedido:` : "Olá! Quero fazer um pedido:");
  lines.push("");

  let total = 0;
  for (const item of input.items) {
    const variation = item.variation?.trim();
    const label = variation ? `${item.name} (${variation})` : item.name;
    total += item.priceCents * item.quantity;
    lines.push(`• ${item.quantity}x ${label} — ${formatPriceCents(item.priceCents)}`);
  }

  lines.push("");
  lines.push(`Total dos itens: ${formatPriceCents(total)}`);
  lines.push("");

  if (input.deliveryType === "delivery") {
    lines.push(`Entrega em Curimatá: ${input.address?.trim() ?? ""}`);
    const note = input.deliveryNote?.trim();
    if (note) lines.push(note);
  } else {
    const store = input.storeAddress?.trim();
    lines.push(store ? `Retirar na loja (${store})` : "Retirar na loja");
  }

  lines.push(`Pagamento: ${input.paymentMethod}`);
  const obs = input.observation?.trim();
  if (obs) lines.push(`Observação: ${obs}`);

  return lines.join("\n");
}

export function buildWhatsAppUrl(phone: string | null | undefined, message: string): string | null {
  const normalized = normalizeWhatsAppNumber(phone);
  if (!normalized) return null;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}
