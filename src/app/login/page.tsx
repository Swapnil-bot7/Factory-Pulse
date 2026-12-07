"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";
import { PulseIcon } from "@/components/Icons";

export default function LoginPage() {
  const router = useRouter();
  const supabaseConfigured = isSupabaseConfigured();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const client = createSupabaseBrowserClient();
    if (!client) return;

    if (!email.trim() || !password) {
      setErrorMsg("Enter your email and password.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    const { error } = await client.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      setErrorMsg(error.message);
      setSubmitting(false);
      return;
    }

    router.push("/");
    router.refresh();
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10 text-slate-100">
      <div className="w-full max-w-md rounded-xl border border-slate-800 bg-slate-900 p-6 shadow-xl sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-amber-500 text-slate-950">
            <PulseIcon className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white">
              FactoryPulse Sign In
            </h1>
            <p className="text-xs text-slate-400">
              Shift Continuity & Verified Resolution Log
            </p>
          </div>
        </div>

        {!supabaseConfigured ? (
          <div className="mt-6 space-y-4 rounded-lg border border-amber-400/50 bg-amber-500/10 p-4 text-sm text-amber-200">
            <p className="font-semibold text-amber-300">
              Demo mode (Supabase not configured)
            </p>
            <p className="text-xs leading-relaxed text-slate-300">
              Supabase environment variables are not configured, so
              authentication is not required. You can explore the simulated
              shift handoff demo directly.
            </p>
            <Link
              href="/"
              className="inline-block rounded-md bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
            >
              Continue in Demo mode →
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSignIn} className="mt-6 space-y-4">
            {errorMsg && (
              <div className="rounded-md border border-red-500/60 bg-red-950/60 px-3 py-2 text-xs font-medium text-red-200">
                {errorMsg}
              </div>
            )}

            <div>
              <label
                htmlFor="email"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-300"
              >
                Work Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="operator@factory.local"
                className="mt-1.5 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-300"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-md bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
            >
              {submitting ? "Signing in..." : "Sign In"}
            </button>

            <p className="border-t border-slate-800 pt-3 text-[11px] leading-relaxed text-slate-400">
              Accounts and roles (<code className="text-slate-200">operator</code>
              , <code className="text-slate-200">technician</code>,{" "}
              <code className="text-slate-200">supervisor</code>) are managed by
              an administrator in Supabase. Users cannot self-assign or elevate
              their own role.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
