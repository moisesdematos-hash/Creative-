"use client";

import { Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { createSupabaseBrowserClient } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase não está configurado neste ambiente.");
      return;
    }

    setLoading(true);
    try {
      if (mode === "signin") {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInErr) throw signInErr;
        router.push("/projects");
      } else {
        const { error: signUpErr } = await supabase.auth.signUp({
          email,
          password,
        });
        if (signUpErr) throw signUpErr;
        setMessage(
          "Conta criada. Se a confirmação de email estiver ativa no Supabase, verifique a sua caixa de entrada."
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro ao autenticar. Tente novamente."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setError(null);
    setMessage(null);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase não está configurado neste ambiente.");
      return;
    }
    setLoading(true);
    try {
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/projects`,
        },
      });
      if (oauthErr) throw oauthErr;
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erro ao iniciar autenticação com Google."
      );
      setLoading(false);
    }
  }

  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center px-6 py-16"
      style={{ backgroundColor: "var(--bg)", color: "var(--fg)" }}
    >
      <div className="fixed right-5 top-5">
        <ThemeToggle />
      </div>
      <div className="surface-card w-full max-w-sm rounded-2xl p-7 shadow-sm">
        <Link href="/landing" className="mb-6 flex items-center justify-center gap-2">
          <div className="btn-brand flex h-8 w-8 items-center justify-center rounded-lg">
            <Sparkles className="h-4 w-4" />
          </div>
          <span
            className="text-sm font-bold tracking-[0.16em]"
            style={{ color: "var(--accent)" }}
          >
            CREATIVE
          </span>
        </Link>

        <h1 className="text-center text-xl font-bold">
          {mode === "signin" ? "Entrar na sua conta" : "Criar conta gratuita"}
        </h1>
        <p className="mt-1 text-center text-xs" style={{ color: "var(--fg-muted)" }}>
          Guarde e sincronize os seus projetos na cloud.
        </p>

        <button
          type="button"
          disabled={loading}
          onClick={() => void handleGoogleLogin()}
          className="btn-press mt-6 flex w-full items-center justify-center gap-2.5 rounded-xl border py-2.5 text-sm font-medium disabled:opacity-60"
          style={{
            borderColor: "var(--border)",
            backgroundColor: "var(--bg-elevated)",
            color: "var(--fg)",
          }}
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/>
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/>
            <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/>
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/>
          </svg>
          Continuar com Google
        </button>

        <div className="my-5 flex items-center gap-3 text-[11px]" style={{ color: "var(--fg-subtle)" }}>
          <span className="h-px flex-1" style={{ backgroundColor: "var(--border)" }} />
          <span>ou com email</span>
          <span className="h-px flex-1" style={{ backgroundColor: "var(--border)" }} />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium" style={{ color: "var(--fg-muted)" }}>
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nome@empresa.com"
              className="w-full rounded-lg border bg-transparent px-3 py-2 text-sm focus:outline-none"
              style={{ borderColor: "var(--border)", color: "var(--fg)" }}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium" style={{ color: "var(--fg-muted)" }}>
              Palavra-passe
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border bg-transparent px-3 py-2 text-sm focus:outline-none"
              style={{ borderColor: "var(--border)", color: "var(--fg)" }}
            />
          </div>

          {error && (
            <p className="rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-500">
              {error}
            </p>
          )}
          {message && (
            <p className="rounded-lg bg-emerald-500/10 px-3 py-2 text-xs text-emerald-500">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-press btn-brand w-full rounded-xl py-2.5 text-sm font-semibold disabled:opacity-60"
          >
            {loading
              ? "A processar..."
              : mode === "signin"
                ? "Entrar"
                : "Criar conta"}
          </button>
        </form>

        <div className="mt-5 text-center text-xs" style={{ color: "var(--fg-muted)" }}>
          {mode === "signin" ? (
            <>
              Ainda não tem conta?{" "}
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setError(null);
                  setMessage(null);
                }}
                className="font-semibold underline"
                style={{ color: "var(--accent)" }}
              >
                Registar
              </button>
            </>
          ) : (
            <>
              Já tem conta?{" "}
              <button
                type="button"
                onClick={() => {
                  setMode("signin");
                  setError(null);
                  setMessage(null);
                }}
                className="font-semibold underline"
                style={{ color: "var(--accent)" }}
              >
                Entrar
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
