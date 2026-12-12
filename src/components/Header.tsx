import { ShoppingBag, MapPin, Sparkles } from "lucide-react";
import { formatPriceCents, type StoreSettings } from "../../shared/contracts";

interface HeaderProps {
  settings: StoreSettings;
  bagCount: number;
  bagTotalCents: number;
  onOpenBag: () => void;
}

export function Header({
  settings,
  bagCount,
  bagTotalCents,
  onOpenBag,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-line/80 bg-canvas/95 backdrop-blur-md">
      {settings.promo_banner_active && settings.promo_banner ? (
        <div className="bg-brand px-4 py-2 text-center text-xs font-medium text-white">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{settings.promo_banner}</span>
          </span>
        </div>
      ) : null}

      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <a
          href="/"
          className="flex min-w-0 items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <img
            src="/logo.jpg"
            alt={`Logo ${settings.store_name}`}
            width={48}
            height={48}
            fetchPriority="high"
            className="h-11 w-11 shrink-0 rounded-2xl border border-line bg-white object-contain p-0.5 shadow-xs sm:h-12 sm:w-12"
          />
          <div className="min-w-0">
            <p className="truncate font-display text-lg font-semibold leading-tight text-earth sm:text-xl">
              {settings.store_name}
            </p>
            <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted">
              <MapPin className="h-3 w-3 shrink-0 text-brand" aria-hidden="true" />
              <span className="truncate">{settings.address}</span>
            </p>
          </div>
        </a>

        <button
          type="button"
          onClick={onOpenBag}
          aria-label={`Abrir sacolinha com ${bagCount} ${bagCount === 1 ? "item" : "itens"}`}
          className="group relative inline-flex shrink-0 items-center gap-2.5 rounded-full border border-brand/25 bg-surface px-3.5 py-2 text-sm font-semibold text-earth shadow-xs transition hover:border-brand hover:bg-blush focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <ShoppingBag
            className="h-4 w-4 text-brand transition group-hover:scale-105"
            aria-hidden="true"
          />
          <span className="hidden sm:inline">
            {bagCount > 0 ? formatPriceCents(bagTotalCents) : "Sacolinha"}
          </span>
          <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-brand px-1.5 py-0.5 text-xs font-bold text-white">
            {bagCount}
          </span>
        </button>
      </div>
    </header>
  );
}
