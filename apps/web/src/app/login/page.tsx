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

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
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
