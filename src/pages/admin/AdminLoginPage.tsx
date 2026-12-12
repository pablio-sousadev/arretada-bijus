import { useState, type FormEvent } from "react";
import { ArrowLeft, Lock } from "lucide-react";
import { motion } from "motion/react";
import {
  CactusMotif,
  CangaceiroHatMotif,
} from "../../components/BrandMotifs";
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
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-4 py-10">
      <CactusMotif className="pointer-events-none absolute -bottom-6 left-4 h-40 w-32 text-brand/10" />
      <CangaceiroHatMotif className="pointer-events-none absolute right-6 top-8 h-24 w-44 text-earth/10" />

      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.42, ease: EASE_EXPO }}
        className="relative z-10 w-full max-w-sm overflow-hidden rounded-3xl border border-line bg-surface shadow-[0_18px_40px_-20px_oklch(0.45_0.18_350/0.35)]"
      >
        <div className="arretada-hero-bg px-6 py-6 text-center text-white">
          <img
            src="/logo.jpg"
            alt="Logo Arretada Bijus"
            width={68}
            height={68}
            className="mx-auto h-17 w-17 rounded-2xl border-2 border-white/60 bg-white object-contain p-1 shadow-md"
          />
          <h1 className="mt-3 font-display text-2xl font-semibold text-white">
            Painel da Loja
          </h1>
          <p className="mt-1 text-xs text-white/90">
            Atualize preços, fotos, disponibilidade e configurações pelo celular.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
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
              className="mt-1 w-full rounded-xl border border-line bg-canvas/70 px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-brand focus:bg-surface"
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
              className="mt-1 w-full rounded-xl border border-line bg-canvas/70 px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-brand focus:bg-surface"
            />
          </div>

          {error ? (
            <motion.p
              role="alert"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
            >
              {error}
            </motion.p>
          ) : null}

          <motion.button
            type="submit"
            whileTap={{ scale: 0.97 }}
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-brand-hover disabled:opacity-60"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span>{submitting ? "Entrando..." : "Entrar no painel"}</span>
          </motion.button>

          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex w-full items-center justify-center gap-1.5 pt-1 text-xs font-semibold text-muted transition hover:text-earth"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Voltar para a vitrine</span>
          </button>
        </form>
      </motion.div>
    </div>
  );
}
