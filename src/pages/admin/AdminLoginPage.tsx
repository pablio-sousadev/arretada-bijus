import { useState, type FormEvent } from "react";
import { ArrowLeft, Lock } from "lucide-react";
import { m } from "motion/react";
import { adminLogin, ApiError } from "../../lib/api";

interface AdminLoginPageProps {
  onSuccess: (email: string) => void;
  onBackToStore: () => void;
}

const EASE_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function AdminLoginPage({
  onSuccess,
  onBackToStore,
}: AdminLoginPageProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await adminLogin(email.trim(), password);
      onSuccess(res.admin.email);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Não foi possível fazer login agora. Tente novamente.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <m.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: EASE_EXPO }}
        className="w-full max-w-sm overflow-hidden rounded-3xl border border-line bg-surface shadow-sm"
      >
        <div className="border-b border-line bg-blush/55 px-6 py-5 text-center">
          <img
            src="/logo.jpg"
            alt="Logo Arretada Bijus"
            width={56}
            height={56}
            className="mx-auto h-14 w-14 rounded-2xl border border-brand/25 bg-surface object-contain p-1"
          />
          <h1 className="mt-3 text-xl font-bold tracking-tight text-earth">
            Painel da Loja
          </h1>
          <p className="mt-1 text-xs text-muted">
            Entre para atualizar preços, fotos, disponibilidade e configurações.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div>
            <label
              htmlFor="admin-email"
              className="block text-xs font-bold text-earth"
            >
              E-mail
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              aria-invalid={error ? "true" : "false"}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="dona@arretadabijus.com"
              className="mt-1 min-h-11 w-full rounded-xl border border-line bg-canvas/75 px-3.5 py-2.5 text-sm text-ink transition focus:border-brand focus:bg-surface"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-bold text-earth"
            >
              Senha
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              aria-invalid={error ? "true" : "false"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Digite sua senha"
              className="mt-1 min-h-11 w-full rounded-xl border border-line bg-canvas/75 px-3.5 py-2.5 text-sm text-ink transition focus:border-brand focus:bg-surface"
            />
          </div>

          {error ? (
            <m.p
              role="alert"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
              className="rounded-xl border border-danger-line bg-danger-soft px-3.5 py-2.5 text-xs font-semibold text-danger-ink"
            >
              {error}
            </m.p>
          ) : null}

          <m.button
            type="submit"
            whileTap={{ scale: 0.97 }}
            disabled={submitting}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-bold text-on-brand shadow-xs transition hover:bg-brand-hover disabled:opacity-60"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span>{submitting ? "Entrando..." : "Entrar no painel"}</span>
          </m.button>

          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-bold text-muted transition hover:bg-blush/50 hover:text-earth"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Voltar para a vitrine</span>
          </button>
        </form>
      </m.div>
    </main>
  );
}
