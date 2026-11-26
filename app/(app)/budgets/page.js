"use client";

import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2, WalletCards } from "lucide-react";
import { EmptyState, PageHeader, Notice, apiRequest, money } from "@/components/ui";

const now = new Date();
export default function BudgetsPage() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ categoryId: "", amount: "", month: now.getMonth() + 1, year: now.getFullYear() });
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    try { setItems(await apiRequest(`/api/budgets?month=${form.month}&year=${form.year}`)); }
    catch (error) { setNotice({ type: "error", text: error.message }); }
  }, [form.month, form.year]);
  useEffect(() => { apiRequest("/api/categories").then((result) => setCategories(result.filter((item) => item.type !== "income"))).catch((e) => setNotice({ type: "error", text: e.message })); }, []);
  useEffect(() => { load(); }, [load]);
  async function createBudget(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await apiRequest("/api/budgets", { method: "POST", body: JSON.stringify({ ...form, amount: Number(form.amount), month: Number(form.month), year: Number(form.year) }) });
      setForm({ ...form, categoryId: "", amount: "" }); setNotice({ type: "success", text: "Monthly budget added." }); await load();
    } catch (error) { setNotice({ type: "error", text: error.message }); }
    finally { setBusy(false); }
  }
  async function editBudget(item) {
    const raw = window.prompt(`New amount for ${item.categoryId.name}`, item.amount);
    if (raw === null) return;
    const amount = Number(raw);
    if (!Number.isFinite(amount) || amount <= 0) return setNotice({ type: "error", text: "Enter a valid budget amount." });
    try { await apiRequest(`/api/budgets/${item._id}`, { method: "PATCH", body: JSON.stringify({ amount }) }); setNotice({ type: "success", text: "Budget updated." }); await load(); }
    catch (error) { setNotice({ type: "error", text: error.message }); }
  }
  async function removeBudget(item) {
    if (!window.confirm(`Remove the ${item.categoryId.name} budget?`)) return;
    try { await apiRequest(`/api/budgets/${item._id}`, { method: "DELETE" }); setNotice({ type: "success", text: "Budget removed." }); await load(); }
    catch (error) { setNotice({ type: "error", text: error.message }); }
  }
  const remaining = items.reduce((sum, item) => sum + Math.max(0, item.amount - item.spent), 0);
  const total = items.reduce((sum, item) => sum + item.amount, 0);
  const spent = items.reduce((sum, item) => sum + item.spent, 0);
  return <div>
    <PageHeader eyebrow="Plan ahead, spend with intention" title="Monthly budgets" description="Set category limits and keep a close eye on progress." />
    <Notice message={notice} onClose={() => setNotice(null)} />
    <div className="mb-5 grid gap-4 sm:grid-cols-3"><div className="card p-5"><p className="muted">Total planned</p><p className="mt-2 text-2xl font-bold">{money(total)}</p></div><div className="card p-5"><p className="muted">Spent so far</p><p className="mt-2 text-2xl font-bold text-rose-600">{money(spent)}</p></div><div className="card p-5"><p className="muted">Remaining</p><p className="mt-2 text-2xl font-bold text-emerald-600">{money(remaining)}</p></div></div>
    <section className="card mb-5 p-5"><h2 className="mb-4 font-bold text-slate-900 dark:text-white">Add a category budget</h2><form onSubmit={createBudget} className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr_1fr_auto]"><div><label className="label">Category</label><select className="field" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} required><option value="">Choose category</option>{categories.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}</select></div><div><label className="label">Monthly limit</label><input className="field" type="number" min="0.01" step="0.01" placeholder="0.00" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required /></div><div><label className="label">Month</label><select className="field" value={form.month} onChange={(e) => setForm({ ...form, month: e.target.value })}>{Array.from({ length: 12 }, (_, i) => <option value={i + 1} key={i}>{new Date(2025, i, 1).toLocaleString(undefined, { month: "long" })}</option>)}</select></div><div><label className="label">Year</label><input className="field" type="number" min="2000" max="2200" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} required /></div><button disabled={busy} className="btn-primary"><Plus size={16} /> Add budget</button></form></section>
    <section className="card p-5"><div className="mb-5 flex items-center justify-between"><div><h2 className="font-bold text-slate-900 dark:text-white">Budget progress</h2><p className="muted mt-1">{new Date(form.year, form.month - 1).toLocaleString(undefined, { month: "long", year: "numeric" })}</p></div><WalletCards className="text-indigo-500" /></div>
      {items.length ? <div className="grid gap-4 md:grid-cols-2">{items.map((item) => { const percent = Math.round(item.spent / item.amount * 100); const clamped = Math.min(100, percent); return <article className="rounded-2xl border border-slate-100 p-4 dark:border-slate-800" key={item._id}><div className="flex items-start justify-between"><div className="flex items-center gap-3"><span className="h-10 w-2 rounded-full" style={{ background: item.categoryId.color }} /><div><h3 className="font-semibold text-slate-800 dark:text-slate-100">{item.categoryId.name}</h3><p className="text-xs text-slate-400">{money(item.spent)} of {money(item.amount)}</p></div></div><div className="flex gap-1"><button onClick={() => editBudget(item)} className="rounded-lg p-2 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600" aria-label="Edit budget"><Pencil size={15} /></button><button onClick={() => removeBudget(item)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label="Delete budget"><Trash2 size={15} /></button></div></div><div className="mt-5 h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className={`h-full rounded-full transition-all duration-700 ${percent >= 100 ? "bg-rose-500" : percent >= 80 ? "bg-amber-400" : "bg-indigo-500"}`} style={{ width: `${clamped}%` }} /></div><div className="mt-2 flex justify-between text-xs"><span className={percent >= 80 ? "font-semibold text-amber-600" : "text-slate-400"}>{percent}% used {percent >= 100 ? "· limit reached" : percent >= 80 ? "· nearing limit" : ""}</span><span className="text-slate-400">{money(Math.max(0, item.amount - item.spent))} left</span></div></article>; })}</div> : <EmptyState title="No budgets for this month" description="Set a budget above to start tracking spending." />}
    </section>
  </div>;
}
