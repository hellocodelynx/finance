"use client";

import { useEffect, useState } from "react";
import { Check, Pencil, Plus, Shield, ShieldAlert, Trash2 } from "lucide-react";
import { EmptyState, PageHeader, Notice, apiRequest, money } from "@/components/ui";

export default function AdminPage() {
  const [tab, setTab] = useState("overview");
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [logs, setLogs] = useState([]);
  const [form, setForm] = useState({ name: "", type: "expense", color: "#6366f1" });
  const [notice, setNotice] = useState(null);
  async function load() {
    try {
      const [nextStats, nextUsers, nextCategories, nextLogs] = await Promise.all([
        apiRequest("/api/admin/stats"), apiRequest("/api/admin/users"), apiRequest("/api/admin/categories"), apiRequest("/api/admin/audit-logs")
      ]);
      setStats(nextStats); setUsers(nextUsers); setCategories(nextCategories); setLogs(nextLogs);
    } catch (error) { setNotice({ type: "error", text: error.message }); }
  }
  useEffect(() => { load(); }, []);
  async function toggleUser(user) {
    try { await apiRequest(`/api/admin/users/${user._id}`, { method: "PATCH", body: JSON.stringify({ active: !user.active }) }); setNotice({ type: "success", text: `${user.name} ${user.active ? "deactivated" : "activated"}.` }); await load(); }
    catch (error) { setNotice({ type: "error", text: error.message }); }
  }
  async function addCategory(event) {
    event.preventDefault();
    try { await apiRequest("/api/admin/categories", { method: "POST", body: JSON.stringify(form) }); setForm({ name: "", type: "expense", color: "#6366f1" }); setNotice({ type: "success", text: "Default category created." }); await load(); }
    catch (error) { setNotice({ type: "error", text: error.message }); }
  }
  async function removeCategory(category) {
    if (!window.confirm(`Delete default category "${category.name}"?`)) return;
    try { await apiRequest(`/api/admin/categories/${category._id}`, { method: "DELETE" }); setNotice({ type: "success", text: "Category removed." }); await load(); }
    catch (error) { setNotice({ type: "error", text: error.message }); }
  }
  async function renameCategory(category) {
    const name = window.prompt("Category name", category.name);
    if (name === null) return;
    if (name.trim().length < 2) return setNotice({ type: "error", text: "Category name must have at least 2 characters." });
    try {
      await apiRequest(`/api/admin/categories/${category._id}`, { method: "PATCH", body: JSON.stringify({ name: name.trim() }) });
      setNotice({ type: "success", text: "Category updated." });
      await load();
    } catch (error) { setNotice({ type: "error", text: error.message }); }
  }
  const tabs = ["overview", "users", "categories", "audit log"];
  return <div><PageHeader eyebrow="Manage the Lumen workspace" title="Admin panel" description="Users, default categories, system health, and audit history." action={<span className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"><Shield size={14} /> Administrator</span>} />
    <Notice message={notice} onClose={() => setNotice(null)} />
    <div className="mb-5 flex flex-wrap gap-2">{tabs.map((name) => <button key={name} onClick={() => setTab(name)} className={`rounded-xl px-4 py-2 text-sm font-semibold capitalize ${tab === name ? "bg-indigo-600 text-white" : "bg-white text-slate-500 dark:bg-slate-900"}`}>{name}</button>)}</div>
    {tab === "overview" && (stats ? <div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[["Total users", stats.users], ["Active users", stats.activeUsers], ["Transactions", stats.transactions], ["Budgets", stats.budgets]].map(([label, value]) => <div key={label} className="card p-5"><p className="muted">{label}</p><p className="mt-2 text-3xl font-bold">{Number(value).toLocaleString()}</p></div>)}</div><section className="card mt-5 p-5"><h2 className="font-bold text-slate-900 dark:text-white">Platform transaction volume</h2><div className="mt-3 flex flex-wrap gap-6">{stats.volume.map((item) => <p key={item._id} className="capitalize text-sm text-slate-500">{item._id}: <strong className="text-slate-900 dark:text-white">{money(item.total)}</strong></p>)}</div><h3 className="mt-5 font-semibold text-slate-900 dark:text-white">Volume by user</h3><div className="mt-3 overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-400 dark:bg-slate-950"><tr><th className="px-4 py-3">User</th><th className="px-4 py-3">Expenses</th><th className="px-4 py-3">Income</th></tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800">{stats.volumeByUser.map((user) => <tr key={user.userId}><td className="px-4 py-3"><p className="font-semibold">{user.name}</p><p className="text-xs text-slate-400">{user.email}</p></td><td className="px-4 py-3">{money(user.expense)}</td><td className="px-4 py-3">{money(user.income)}</td></tr>)}</tbody></table></div></section></div> : <div className="card p-8 text-slate-500">Loading system statistics…</div>)}
    {tab === "users" && <section className="card overflow-hidden"><div className="border-b border-slate-100 p-5 dark:border-slate-800"><h2 className="font-bold">Users <span className="ml-1 text-sm font-normal text-slate-400">{users.length}</span></h2></div>{users.length ? <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-400 dark:bg-slate-950"><tr><th className="px-5 py-3">User</th><th className="px-5 py-3">Role</th><th className="px-5 py-3">Joined</th><th className="px-5 py-3">Status</th><th className="px-5 py-3" /></tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800">{users.map((user) => <tr key={user._id}><td className="px-5 py-4"><p className="font-semibold">{user.name}</p><p className="text-xs text-slate-400">{user.email}</p></td><td className="px-5 py-4 capitalize">{user.role}</td><td className="px-5 py-4 text-slate-500">{new Date(user.createdAt).toLocaleDateString()}</td><td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${user.active ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{user.active ? "Active" : "Inactive"}</span></td><td className="px-5 py-4 text-right"><button onClick={() => toggleUser(user)} className="btn-secondary !py-1.5">{user.active ? <ShieldAlert size={14} /> : <Check size={14} />}{user.active ? "Deactivate" : "Activate"}</button></td></tr>)}</tbody></table></div> : <EmptyState title="No users found" />}</section>}
    {tab === "categories" && <div><form onSubmit={addCategory} className="card mb-5 grid items-end gap-3 p-5 sm:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr_auto]"><div><label className="label">Category name</label><input className="field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} minLength={2} maxLength={50} required /></div><div><label className="label">Type</label><select className="field" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="expense">Expense</option><option value="income">Income</option><option value="both">Both</option></select></div><div><label className="label">Color</label><input className="field h-[42px] p-1" type="color" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} /></div><button className="btn-primary"><Plus size={16} /> Add default</button></form><section className="card divide-y divide-slate-100 dark:divide-slate-800">{categories.length ? categories.map((category) => <div key={category._id} className="flex items-center justify-between p-4"><div className="flex items-center gap-3"><span className="h-3 w-3 rounded-full" style={{ background: category.color }} /><div><p className="font-semibold">{category.name}</p><p className="text-xs capitalize text-slate-400">{category.type}</p></div></div><div><button onClick={() => renameCategory(category)} className="rounded-lg p-2 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600" aria-label="Edit category"><Pencil size={15} /></button><button onClick={() => removeCategory(category)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label="Delete category"><Trash2 size={16} /></button></div></div>) : <EmptyState title="No default categories" />}</section></div>}
    {tab === "audit log" && <section className="card overflow-hidden"><div className="border-b border-slate-100 p-5 dark:border-slate-800"><h2 className="font-bold">Recent administrative activity</h2><p className="muted mt-1">Latest 200 audit events</p></div>{logs.length ? <div className="divide-y divide-slate-100 dark:divide-slate-800">{logs.map((log) => <div className="flex flex-wrap items-center justify-between gap-2 p-4" key={log._id}><div><p className="font-semibold text-slate-800 dark:text-slate-100">{log.action}</p><p className="mt-1 text-xs text-slate-400">{log.actorId?.name || "System"} · {log.targetType} · {log.targetId || "—"}</p></div><time className="text-xs text-slate-400">{new Date(log.createdAt).toLocaleString()}</time></div>)}</div> : <EmptyState title="No audit events yet" />}</section>}
  </div>;
}
