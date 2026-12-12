# DESIGN.md — Arretada Bijus

## Register Split
- **Vitrine (`/`):** **Brand** register (Committed palette). Expressive, warm, regional nordestino boutique feel inspired by `@arretadabijus` (Curimatá-PI).
- **Painel (`/admin`):** **Product** register (Restrained). Calm, scannable mobile-first operational UI with sans-serif headings and zero decorative background illustrations.

## Typography
- **Display (Vitrine only):** `Bricolage Grotesque` (600, 700) — festive, warm, artisanal personality.
- **UI & Body (Vitrine + `/admin`):** `Nunito Sans` (400, 600, 700) — legible, friendly humanist sans.

## OKLCH Color Tokens (`src/index.css`)
- **Canvas:** `--color-canvas` (`oklch(0.955 0.028 350)` / `#ffe9f3`) — velvet blush backdrop.
- **Surface:** `--color-surface` (`oklch(0.992 0.008 350)`) — tinted warm pearl cards (never pure `#fff`).
- **On-Brand:** `--color-on-brand` (`oklch(0.992 0.006 350)`) — tinted light ink on brand/cocoa surfaces.
- **Primary Brand:** `--color-brand` (`oklch(0.57 0.245 350)`), hover `--color-brand-hover` (`oklch(0.50 0.235 350)`).
- **Regional Earth / Cocoa:** `--color-earth` (`oklch(0.35 0.082 52)`), `--color-cocoa` (`oklch(0.26 0.055 48)`), `--color-gold` (`oklch(0.76 0.14 82)`).
- **Semantic States:** `--color-whatsapp`, `--color-success*`, `--color-warning*`, `--color-danger*`.

## Accessibility & Motion Rules
- Minimum touch target: **`44×44px`** (`min-h-11` / `h-11 w-11`) on interactive mobile controls.
- Minimum WCAG AA text contrast (`>= 4.5:1`), global `:focus-visible` ring (`2px solid var(--color-brand)`), skip-link + strict `h1 -> h2 -> h3` hierarchy + `<main>` landmarks on all routes.
- Motion via `<MotionConfig reducedMotion="user">` + `<LazyMotion features={domMax} strict>` with exponential ease-out curves (`ease-out-quint` / `ease-out-expo`), plus native `<dialog closedby="any">` top-layer `@starting-style` transitions.
