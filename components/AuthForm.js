"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Wallet } from "lucide-react";

export default function AuthForm({ mode }) {
  const isRegister = mode === "register";
  const router = useRouter();
  const search = useSearchParams();
  const [values, setValues] = useState({ name: "", email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setError("");
    if (isRegister && values.name.trim().length < 2) return setError("Enter your name (at least 2 characters).");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) return setError("Enter a valid email address.");
    if (values.password.length < 8) return setError("Password must be at least 8 characters.");
    setBusy(true);
    try {
      const response = await fetch(`/api/auth/${isRegister ? "register" : "login"}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      const result = await response.json();
      if (!result.success) throw new Error(result.error || "Unable to continue");
      if (isRegister) router.push("/login?registered=1");
      else {
        const next = search.get("next");
        router.replace(next?.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
        router.refresh();
      }
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="grid min-h-screen bg-white dark:bg-slate-950 lg:grid-cols-[1.05fr_.95fr]">
      <section className="relative hidden overflow-hidden bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-700 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-36 -top-32 h-[32rem] w-[32rem] rounded-full border border-white/10" /><div className="absolute -right-16 -top-12 h-[24rem] w-[24rem] rounded-full border border-white/10" />
        <Link href="/login" className="relative flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/15"><Wallet /></span><span className="text-xl font-bold">Lumen</span></Link>
        <div className="relative max-w-xl"><div className="mb-5 inline-flex rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-indigo-100">YOUR FINANCES, IN FOCUS</div><h1 className="text-5xl font-bold leading-[1.12]">Build better habits.<br />Feel good about money.</h1><p className="mt-5 max-w-md text-lg leading-7 text-indigo-100">See where your money goes, plan your next move, and stay ahead of your goals.</p><div className="mt-10 flex gap-2"><i className="h-1.5 w-8 rounded-full bg-white" /><i className="h-1.5 w-4 rounded-full bg-white/40" /><i className="h-1.5 w-4 rounded-full bg-white/40" /></div></div>
        <p className="relative text-xs text-indigo-200">Private by design · Made for everyday clarity</p>
      </section>
      <section className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-[410px]">
          <div className="mb-10 lg:hidden"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-indigo-600 text-white"><Wallet /></span></div>
          <p className="text-sm font-semibold text-indigo-600">{isRegister ? "GET STARTED" : "WELCOME BACK"}</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">{isRegister ? "Create your account" : "Sign in to Lumen"}</h2>
          <p className="mt-2 text-sm text-slate-500">{isRegister ? "A clearer view of your finances starts here." : "Your money picture is waiting for you."}</p>
          {search.get("registered") && <div className="mt-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">Account created. Sign in to continue.</div>}
          <form onSubmit={submit} className="mt-8 space-y-4">
            {isRegister && <div><label className="label" htmlFor="name">Name</label><input id="name" className="field" autoComplete="name" value={values.name} onChange={(e) => setValues({ ...values, name: e.target.value })} required /></div>}
            <div><label className="label" htmlFor="email">Email address</label><input id="email" type="email" className="field" autoComplete="email" value={values.email} onChange={(e) => setValues({ ...values, email: e.target.value })} required /></div>
            <div><label className="label" htmlFor="password">Password</label><div className="relative"><input id="password" type={showPassword ? "text" : "password"} className="field pr-11" autoComplete={isRegister ? "new-password" : "current-password"} value={values.password} onChange={(e) => setValues({ ...values, password: e.target.value })} minLength={8} required /><button type="button" className="absolute right-3 top-3 text-slate-400" onClick={() => setShowPassword(!showPassword)} aria-label="Toggle password visibility">{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></div>
            {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
            <button disabled={busy} className="btn-primary mt-2 w-full !py-3">{busy ? "Please wait…" : isRegister ? "Create account" : "Sign in"} {!busy && <ArrowRight size={16} />}</button>
          </form>
          <p className="mt-7 text-center text-sm text-slate-500">{isRegister ? "Already have an account?" : "New to Lumen?"} <Link className="font-semibold text-indigo-600 hover:text-indigo-700" href={isRegister ? "/login" : "/register"}>{isRegister ? "Sign in" : "Create account"}</Link></p>
          {!isRegister && <div className="mt-8 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900">Demo user: <strong>demo@example.com</strong> · <strong>Demo1234!</strong></div>}
        </div>
      </section>
    </div>
  );
}
