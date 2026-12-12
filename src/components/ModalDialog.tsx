import { useCallback, useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  titleId: string;
  title: string;
  subtitle?: string;
  variant?: "center" | "drawer";
  children: ReactNode;
}

let cachedDisplayTransition: boolean | undefined;

function canTransitionDisplay(): boolean {
  if (cachedDisplayTransition !== undefined) return cachedDisplayTransition;
  if (
    typeof window === "undefined" ||
    !window.CSS?.supports?.("transition-behavior", "allow-discrete") ||
    !document.body
  ) {
    return false;
  }
  const probe = document.createElement("div");
  probe.style.cssText =
    "transition: display 1s allow-discrete !important; display: block;";
  document.body.appendChild(probe);
  void getComputedStyle(probe).display;
  probe.style.display = "none";
  cachedDisplayTransition = getComputedStyle(probe).display === "block";
  probe.remove();
  return cachedDisplayTransition;
}

function supportsTopLayerExit(): boolean {
  return Boolean(
    typeof window !== "undefined" &&
      window.CSS?.supports?.("overlay", "auto") &&
      canTransitionDisplay(),
  );
}

export function ModalDialog({
  open,
  onClose,
  titleId,
  title,
  subtitle,
  variant = "center",
  children,
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const animatedClose = useCallback(async () => {
    const dialog = dialogRef.current;
    if (!dialog || !dialog.open) return;

    if (!supportsTopLayerExit()) {
      dialog.setAttribute("data-closing", "");
      const animations = dialog.getAnimations({ subtree: true });
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((a) => a.finished)),
          new Promise((r) => window.setTimeout(r, 320)),
        ]);
      }
      if (!dialog.hasAttribute("data-closing")) return;
      dialog.removeAttribute("data-closing");
    }

    dialog.close();
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.removeAttribute("data-closing");
      dialog.showModal();
    } else if (!open && dialog.open) {
      void animatedClose();
    }
  }, [open, animatedClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.removeAttribute("data-closing");
      if (open) onClose();
    };
    const handleCancel = (event: Event) => {
      if (!supportsTopLayerExit()) {
        event.preventDefault();
        void animatedClose();
      }
    };

    dialog.addEventListener("close", handleClose);
    dialog.addEventListener("cancel", handleCancel);

    // Fallback for browsers without native closedby="any" support (e.g., Safari)
    const supportsClosedBy =
      typeof HTMLDialogElement !== "undefined" &&
      "closedBy" in HTMLDialogElement.prototype;

    const handleBackdropClick = (event: MouseEvent) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) void animatedClose();
    };

    if (!supportsClosedBy) {
      dialog.addEventListener("click", handleBackdropClick);
    }

    return () => {
      dialog.removeEventListener("close", handleClose);
      dialog.removeEventListener("cancel", handleCancel);
      if (!supportsClosedBy) {
        dialog.removeEventListener("click", handleBackdropClick);
      }
    };
  }, [open, onClose, animatedClose]);

  const panelClasses =
    variant === "drawer"
      ? "fixed inset-x-0 bottom-0 top-auto m-0 w-full max-w-none max-h-[92dvh] rounded-t-3xl border-t border-line bg-surface p-0 shadow-2xl md:inset-y-0 md:left-auto md:right-0 md:h-dvh md:max-h-none md:w-full md:max-w-md md:rounded-none md:rounded-l-3xl md:border-l md:border-t-0"
      : "m-auto w-[calc(100%-1.5rem)] max-w-lg max-h-[90dvh] rounded-3xl border border-line bg-surface p-0 shadow-2xl";

  return (
    <dialog
      ref={dialogRef}
      data-variant={variant}
      aria-labelledby={titleId}
      className={panelClasses}
      {...({ closedby: "any" } as Record<string, string>)}
    >
      {open ? (
        <div className="flex max-h-[92dvh] flex-col md:max-h-dvh">
          <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-line bg-blush/45 px-5 py-4 backdrop-blur-sm">
            <div className="min-w-0">
              <h2
                id={titleId}
                className="font-display text-xl font-semibold tracking-tight text-earth"
              >
                {title}
              </h2>
              {subtitle ? (
                <p className="mt-0.5 text-xs text-muted">{subtitle}</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => void animatedClose()}
              aria-label="Fechar janela"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink transition hover:border-brand/50 hover:bg-blush active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="overflow-y-auto px-5 py-4">{children}</div>
        </div>
      ) : null}
    </dialog>
  );
}
