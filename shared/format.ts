/** 1590 -> "R$ 15,90" (espaço ASCII, sem Intl/NBSP e sem dependência de Zod). */
export function formatPriceCents(priceCents: number): string {
  const cents = Math.round(priceCents);
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  const reais = Math.floor(abs / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const rest = String(abs % 100).padStart(2, "0");
  return `${sign}R$ ${reais},${rest}`;
}
