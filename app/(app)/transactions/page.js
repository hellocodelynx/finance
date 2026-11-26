"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { EmptyState, PageHeader, Notice, apiRequest, money } from "@/components/ui";

const blank = { amount: "", type: "expense", categoryId: "", date: new Date().toISOString().slice(0, 10), paymentMode: "card", note: "", recurring: false };
export default function TransactionsPage() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState({ search: "", type: "", categoryId: "", from: "", to: "" });
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const availableCategories = useMemo(() => categories.filter((category) => category.type === "both" || category.type === form.type), [categories, form.type]);

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams({ page, limit: 10 });
      Object.entries(filter).forEach(([key, value]) => { if (value) params.set(key, value); });
      const result = await apiRequest(`/api/transactions?${params}`);
      setItems(result.items); setPages(Math.max(1, result.pages));
    } catch (error) { setNotice({ type: "error", text: error.message }); }
  }, [filter, page]);

  useEffect(() => { apiRequest("/api/categories").then(setCategories).catch((error) => setNotice({ type: "error", text: error.message })); }, []);
  useEffect(() => { if (new URLSearchParams(window.location.search).get("new") === "1") setOpen(true); }, []);
  useEffect(() => { load(); }, [load]);
  function startEdit(item) {
    setEditing(item._id);
    setForm({ amount: item.amount, type: item.type, categoryId: item.categoryId?._id || item.categoryId, date: new Date(item.date).toISOString().slice(0, 10), paymentMode: item.paymentMode, note: item.note || "", recurring: item.recurring });
    setOpen(true);
  }
  function closeForm() { setOpen(false); setEditing(null); setForm(blank); }
  async function save(event) {
    event.preventDefault();
    if (!form.categoryId || !form.amount) return setNotice({ type: "error", text: "Choose a category and enter an amount." });
    setBusy(true);
    try {
      const payload = { ...form, amount: Number(form.amount), date: new Date(`${form.date}T12:00:00`).toISOString() };
      await apiRequest(editing ? `/api/transactions/${editing}` : "/api/transactions", { method: editing ? "PATCH" : "POST", body: JSON.stringify(payload) });
      closeForm(); setNotice({ type: "success", text: editing ? "Transaction updated." : "Transaction added." }); await load();
    } catch (error) { setNotice({ type: "error", text: error.message }); }
    finally { setBusy(false); }
  }
  async function remove(id) {
    if (!window.confirm("Delete this transaction? This cannot be undone.")) return;
    try { await apiRequest(`/api/transactions/${id}`, { method: "DELETE" }); setNotice({ type: "success", text: "Transaction deleted." }); await load(); }
    catch (error) { setNotice({ type: "error", text: error.message }); }
  }
  return <div>
    <PageHeader eyebrow="Keep every dollar accounted for" title="Transactions" description="Add, search, and manage your income and spending." action={<button className="btn-primary" onClick={() => { setEditing(null); setForm(blank); setOpen(true); }}><Plus size={17} /> Add transaction</button>} />
    <Notice message={notice} onClose={() => setNotice(null)} />
    <section className="card mb-5 p-4">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        <div className="relative"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className="field pl-9" placeholder="Search notes…" value={filter.search} onChange={(e) => { setPage(1); setFilter({ ...filter, search: e.target.value }); }} /></div>
        <select className="field" value={filter.type} onChange={(e) => { setPage(1); setFilter({ ...filter, type: e.target.value }); }}><option value="">All types</option><option value="expense">Expense</option><option value="income">Income</option></select>
        <select className="field" value={filter.categoryId} onChange={(e) => { setPage(1); setFilter({ ...filter, categoryId: e.target.value }); }}><option value="">All categories</option>{categories.map((category) => <option value={category._id} key={category._id}>{category.name}</option>)}</select>
        <input aria-label="From date" className="field" type="date" value={filter.from} onChange={(e) => { setPage(1); setFilter({ ...filter, from: e.target.value }); }} />
        <input aria-label="To date" className="field" type="date" value={filter.to} onChange={(e) => { setPage(1); setFilter({ ...filter, to: e.target.value }); }} />
      </div>
    </section>
    <section className="card overflow-hidden">
      {items.length ? <><div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-400 dark:bg-slate-950"><tr><th className="px-5 py-3 font-semibold">Transaction</th><th className="px-5 py-3 font-semibold">Category</th><th className="px-5 py-3 font-semibold">Date</th><th className="px-5 py-3 font-semibold">Payment</th><th className="px-5 py-3 text-right font-semibold">Amount</th><th className="px-5 py-3" /></tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800">{items.map((item) => <tr key={item._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"><td className="px-5 py-4"><p className="font-semibold text-slate-800 dark:text-slate-100">{item.note || item.categoryId?.name || "Transaction"} {item.unusual && <span className="ml-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700">Unusual</span>}</p><p className="mt-1 text-xs capitalize text-slate-400">{item.type}{item.recurring ? " · recurring" : ""}</p></td><td className="px-5 py-4"><span className="inline-flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.categoryId?.color || "#6366f1" }} />{item.categoryId?.name || "Category"}</span></td><td className="px-5 py-4 text-slate-500">{new Date(item.date).toLocaleDateString()}</td><td className="px-5 py-4 capitalize text-slate-500">{item.paymentMode}</td><td className={`px-5 py-4 text-right font-semibold ${item.type === "income" ? "text-emerald-600" : "text-slate-800 dark:text-slate-100"}`}>{item.type === "income" ? "+" : "−"}{money(item.amount)}</td><td className="px-5 py-4 text-right"><button onClick={() => startEdit(item)} className="rounded-lg p-2 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600" aria-label="Edit transaction"><Pencil size={15} /></button><button onClick={() => remove(item._id)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label="Delete transaction"><Trash2 size={15} /></button></td></tr>)}</tbody></table></div><div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 dark:border-slate-800"><p className="text-xs text-slate-400">Page {page} of {pages}</p><div className="flex gap-2"><button disabled={page <= 1} className="btn-secondary !p-2" onClick={() => setPage(page - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button><button disabled={page >= pages} className="btn-secondary !p-2" onClick={() => setPage(page + 1)} aria-label="Next page"><ChevronRight size={16} /></button></div></div></> : <EmptyState title="No transactions found" description="Try adjusting your filters or add a new transaction." />}
    </section>
    {open && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) closeForm(); }}><form onSubmit={save} className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900"><div className="mb-5 flex items-center justify-between"><div><h2 className="text-lg font-bold text-slate-900 dark:text-white">{editing ? "Edit transaction" : "New transaction"}</h2><p className="muted mt-1">Record a payment or income</p></div><button type="button" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800" onClick={closeForm} aria-label="Close"><X size={18} /></button></div><div className="grid gap-4 sm:grid-cols-2"><div><label className="label">Type</label><select className="field" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value, categoryId: "" })}><option value="expense">Expense</option><option value="income">Income</option></select></div><div><label className="label">Amount</label><input className="field" type="number" min="0.01" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required /></div><div><label className="label">Category</label><select className="field" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} required><option value="">Select category</option>{availableCategories.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}</select></div><div><label className="label">Date</label><input className="field" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required /></div><div><label className="label">Payment mode</label><select className="field" value={form.paymentMode} onChange={(e) => setForm({ ...form, paymentMode: e.target.value })}><option value="card">Card</option><option value="cash">Cash</option><option value="bank">Bank transfer</option><option value="wallet">Digital wallet</option><option value="other">Other</option></select></div><div className="flex items-end pb-2"><label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300"><input type="checkbox" checked={form.recurring} onChange={(e) => setForm({ ...form, recurring: e.target.checked })} />Recurring transaction</label></div><div className="sm:col-span-2"><label className="label">Note</label><input className="field" maxLength={500} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="What was this for?" /></div></div><div className="mt-6 flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={closeForm}>Cancel</button><button className="btn-primary" disabled={busy}>{busy ? "Saving…" : editing ? "Save changes" : "Add transaction"}</button></div></form></div>}
  </div>;
}
