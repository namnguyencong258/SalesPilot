import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { loginRequest } from "../features/auth/auth.api";

export function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("admin@crm.local");
  const [password, setPassword] = useState("Admin123!");

  const loginMutation = useMutation({
    mutationFn: () => loginRequest(email, password),
    onSuccess: () => navigate("/"),
  });

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 p-6">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(148,163,184,0.25),_transparent_55%)]" />
      <div className="pointer-events-none absolute -right-32 -top-32 h-72 w-72 rounded-full bg-sky-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-36 -left-24 h-80 w-80 rounded-full bg-indigo-500/20 blur-3xl" />
      <form
        className="relative z-10 w-full max-w-md space-y-5 rounded-2xl border border-white/20 bg-white/95 p-7 shadow-2xl backdrop-blur"
        onSubmit={(event) => {
          event.preventDefault();
          loginMutation.mutate();
        }}
      >
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Welcome back</p>
          <h1 className="text-2xl font-semibold text-slate-900">Sign in to SalesPilot CRM</h1>
          <p className="mt-1 text-sm text-slate-600">Use your account credentials to continue.</p>
        </div>
        <label className="block space-y-1">
          <span className="text-sm font-medium text-slate-700">Email</span>
          <input
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
            onChange={(event) => setEmail(event.target.value)}
            type="email"
            value={email}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-medium text-slate-700">Password</span>
          <input
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
            onChange={(event) => setPassword(event.target.value)}
            type="password"
            value={password}
          />
        </label>
        {loginMutation.isError && (
          <p className="text-sm text-red-600">Login failed. Please verify your credentials.</p>
        )}
        <button
          className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={loginMutation.isPending}
          type="submit"
        >
          {loginMutation.isPending ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </div>
  );
}
