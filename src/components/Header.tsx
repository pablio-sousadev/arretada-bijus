import { MapPin, ShoppingBag, Sparkles } from "lucide-react";
import { motion, useScroll, useSpring } from "motion/react";
import { formatPriceCents, type StoreSettings } from "../../shared/contracts";

interface HeaderProps {
  settings: StoreSettings;
  bagCount: number;
  bagTotalCents: number;
  onOpenBag: () => void;
}

const EASE_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function Header({
  settings,
  bagCount,
  bagTotalCents,
  onOpenBag,
}: HeaderProps) {
  const { scrollYProgress } = useScroll();
  const progressX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <header className="sticky top-0 z-30 border-b border-line/85 bg-surface/88 backdrop-blur-md">
      {settings.promo_banner_active && settings.promo_banner ? (
        <div className="bg-cocoa px-4 py-2 text-center text-xs font-medium text-blush">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
            <span>{settings.promo_banner}</span>
          </span>
        </div>
      ) : null}

      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <a
          href="/"
          className="group flex min-w-0 items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <img
            src="/logo.jpg"
            alt={`Logo ${settings.store_name}`}
            width={48}
            height={48}
            fetchPriority="high"
            className="h-11 w-11 shrink-0 rounded-2xl border border-brand/25 bg-white object-contain p-0.5 shadow-xs transition duration-300 group-hover:scale-105 sm:h-12 sm:w-12"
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

        <motion.button
          type="button"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.96 }}
          transition={{ duration: 0.16, ease: EASE_EXPO }}
          onClick={onOpenBag}
          aria-label={`Abrir sacolinha com ${bagCount} ${bagCount === 1 ? "item" : "itens"}`}
          className="group relative inline-flex shrink-0 items-center gap-2.5 rounded-full border border-brand/35 bg-blush/75 px-3.5 py-2 text-sm font-semibold text-earth shadow-xs transition hover:border-brand hover:bg-blush-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <ShoppingBag
            className="h-4 w-4 text-brand transition-transform duration-200 group-hover:-rotate-6"
            aria-hidden="true"
          />
          <span className="hidden sm:inline">
            {bagCount > 0 ? formatPriceCents(bagTotalCents) : "Sacolinha"}
          </span>
          <motion.span
            key={bagCount}
            initial={{ scale: 0.72 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.24, ease: EASE_EXPO }}
            className="inline-flex min-w-5 items-center justify-center rounded-full bg-brand px-1.5 py-0.5 text-xs font-bold text-white shadow-xs"
          >
            {bagCount}
          </motion.span>
        </motion.button>
      </div>

      {/* Subtle scroll progress accent along sticky header */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX: progressX }}
        className="h-[2.5px] w-full origin-left bg-brand/85"
      />
    </header>
  );
}
