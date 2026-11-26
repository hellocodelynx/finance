"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Inbox } from "lucide-react";

export function PageHeader({ eyebrow, title, description, action }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="mb-1 text-xs font-bold uppercase tracking-[.15em] text-indigo-500">{eyebrow}</p>}
        <h1 className="page-title">{title}</h1>
        {description && <p className="muted mt-1.5">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ title = "Nothing to see here yet", description = "Your data will show up here once you get started." }) {
  return (
    <div className="grid min-h-48 place-items-center py-9 text-center">
      <div>
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800"><Inbox size={22} /></span>
        <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">{title}</p>
        <p className="mt-1 text-xs text-slate-500">{description}</p>
      </div>
    </div>
  );
}

export function Skeleton({ className = "" }) {
  return <div className={`animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800 ${className}`} />;
}

function AnimatedValue({ value, suffix }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const target = Number(value || 0);
    const start = performance.now();
    let frame;
    const tick = (time) => {
      const progress = Math.min(1, (time - start) / 550);
      setCount(target * (1 - (1 - progress) ** 3));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <>{count.toLocaleString(undefined, { minimumFractionDigits: suffix === "%" ? 0 : 2, maximumFractionDigits: suffix === "%" ? 0 : 2 })}</>;
}

export function StatCard({ title, value, prefix = "$", suffix = "", icon: Icon, tone = "indigo", hint }) {
  const colors = {
    indigo: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300",
    green: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300",
    rose: "bg-rose-50 text-rose-600 dark:bg-rose-950 dark:text-rose-300",
    violet: "bg-violet-50 text-violet-600 dark:bg-violet-950 dark:text-violet-300"
  };
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .3 }} className="card p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{prefix}<AnimatedValue value={value} suffix={suffix} />{suffix}</p>
        </div>
        {Icon && <span className={`grid h-10 w-10 place-items-center rounded-xl ${colors[tone]}`}><Icon size={18} /></span>}
      </div>
      {hint && <p className="mt-3 text-xs text-slate-400">{hint}</p>}
    </motion.div>
  );
}

export function Notice({ message, onClose }) {
  if (!message) return null;
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`fixed bottom-5 right-5 z-50 flex max-w-[calc(100vw-2.5rem)] items-center justify-between gap-5 rounded-xl px-4 py-3 text-sm text-white shadow-lg ${message.type === "error" ? "bg-rose-600" : "bg-emerald-600"}`} role="status">
      {message.text}<button onClick={onClose} aria-label="Dismiss">×</button>
    </motion.div>
  );
}

export async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { ...(options.body ? { "Content-Type": "application/json" } : {}), ...options.headers }
  });
  const result = await response.json();
  if (!result.success) throw new Error(result.error || "Request failed");
  return result.data;
}

export const money = (value) => `$${Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
