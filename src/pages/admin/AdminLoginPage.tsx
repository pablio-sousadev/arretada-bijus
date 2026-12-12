import { useState, type FormEvent } from "react";
import { ArrowLeft, Lock } from "lucide-react";
import { adminLogin, ApiError } from "../../lib/api";

interface AdminLoginPageProps {
  onSuccess: (email: string) => void;
  onBackToStore: () => void;
}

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
    <div className="flex min-h-dvh flex-col items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-sm rounded-3xl border border-line bg-surface p-6 shadow-sm sm:p-7">
        <div className="flex flex-col items-center text-center">
          <img
            src="/logo.jpg"
            alt="Logo Arretada Bijus"
            width={64}
            height={64}
            className="h-16 w-16 rounded-2xl border border-line bg-white object-contain p-1"
          />
          <h1 className="mt-4 font-display text-2xl font-semibold text-earth">
            Painel da Loja
          </h1>
          <p className="mt-1 text-xs text-muted">
            Entre para atualizar preços, fotos, disponibilidade e configurações.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="block text-xs font-semibold text-earth"
            >
              E-mail
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="dona@arretadabijus.com"
              className="mt-1 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-brand"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-semibold text-earth"
            >
              Senha
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Digite sua senha"
              className="mt-1 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-brand"
            />
          </div>

          {error ? (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
            >
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-hover disabled:opacity-60"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span>{submitting ? "Entrando..." : "Entrar no painel"}</span>
          </button>
        </form>

        <button
          type="button"
          onClick={onBackToStore}
          className="mt-5 inline-flex w-full items-center justify-center gap-1.5 text-xs font-semibold text-muted transition hover:text-earth"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Voltar para a vitrine</span>
        </button>
      </div>
    </div>
  );
}
