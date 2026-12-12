import { useId, useState } from "react";
import { Check, Copy, ExternalLink, Info } from "lucide-react";
import { ModalDialog } from "./ModalDialog";

interface WhatsAppPreviewModalProps {
  open: boolean;
  onClose: () => void;
  message: string;
  whatsappUrl: string | null;
}

export function WhatsAppPreviewModal({
  open,
  onClose,
  message,
  whatsappUrl,
}: WhatsAppPreviewModalProps) {
  const titleId = useId();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      titleId={titleId}
      title={whatsappUrl ? "Pedido pronto para o WhatsApp" : "Prévia da mensagem do WhatsApp"}
      subtitle={
        whatsappUrl
          ? "Caso o WhatsApp não tenha aberto automaticamente, use os botões abaixo."
          : "Modo demonstração: número do WhatsApp ainda não configurado no painel."
      }
      variant="center"
    >
      <div className="space-y-4">
        {!whatsappUrl ? (
          <div className="flex items-start gap-2.5 rounded-2xl border border-brand/25 bg-blush/70 p-3.5 text-xs leading-relaxed text-earth">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
            <p>
              Assim que a dona cadastrar o número oficial da loja em{" "}
              <strong>/admin → Configurações da loja</strong>, clicar em finalizar vai
              abrir direto a conversa no WhatsApp com esta mensagem pronta.
            </p>
          </div>
        ) : null}

        <div className="rounded-2xl border border-success-line bg-success-soft p-4">
          <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-ink">
            {message}
          </pre>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-line bg-canvas px-4 py-3 text-sm font-bold text-earth transition hover:border-brand hover:bg-blush"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-success" aria-hidden="true" />
                <span>Mensagem copiada</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>Copiar mensagem</span>
              </>
            )}
          </button>

          {whatsappUrl ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-whatsapp px-4 py-3 text-sm font-bold text-on-brand transition hover:bg-whatsapp-hover"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span>Abrir WhatsApp</span>
            </a>
          ) : null}
        </div>
      </div>
    </ModalDialog>
  );
}
