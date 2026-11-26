"use client";

import { useEffect, useState } from "react";
import { Download, FileSpreadsheet, FileText } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { EmptyState, PageHeader, Notice, apiRequest, money } from "@/components/ui";

export default function ReportsPage() {
  const now = new Date();
  const [period, setPeriod] = useState("month");
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [data, setData] = useState(null);
  const [notice, setNotice] = useState(null);
  useEffect(() => {
    apiRequest(`/api/reports?period=${period}&month=${month}&year=${year}`).then(setData).catch((error) => setNotice({ type: "error", text: error.message }));
  }, [period, month, year]);
  const totals = data?.totals || [];
  const income = totals.find((item) => item._id === "income")?.total || 0;
  const expense = totals.find((item) => item._id === "expense")?.total || 0;
  function csv() {
    if (!data) return;
    const rows = [["Date", "Type", "Category", "Amount", "Payment mode", "Note"], ...data.transactions.map((item) => [new Date(item.date).toLocaleDateString(), item.type, item.categoryId?.name || "Category", item.amount, item.paymentMode, item.note || ""])];
    const content = rows.map((row) => row.map((field) => `"${String(field).replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
    link.download = `lumen-report-${period}-${year}-${month}.csv`; link.click(); URL.revokeObjectURL(link.href);
  }
  async function pdf() {
    if (!data) return;
    try {
      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF();
      doc.setFontSize(20); doc.text("Lumen Finance Report", 14, 20);
      doc.setFontSize(11); doc.text(`${period === "year" ? "Year" : new Date(year, month - 1).toLocaleString(undefined, { month: "long" })} ${year}`, 14, 29);
      doc.text(`Income: ${money(income)}   Expenses: ${money(expense)}   Balance: ${money(income - expense)}`, 14, 40);
      doc.setFontSize(9); let y = 52;
      doc.text("Date", 14, y); doc.text("Type", 43, y); doc.text("Category", 67, y); doc.text("Amount", 119, y); doc.text("Note", 150, y); y += 6;
      data.transactions.forEach((item) => {
        if (y > 280) { doc.addPage(); y = 20; }
        doc.text(new Date(item.date).toLocaleDateString(), 14, y);
        doc.text(item.type, 43, y);
        doc.text(String(item.categoryId?.name || "Category").slice(0, 22), 67, y);
        doc.text(money(item.amount), 119, y);
        doc.text(String(item.note || "").slice(0, 25), 150, y);
        y += 6;
      });
      doc.save(`lumen-report-${period}-${year}-${month}.pdf`);
    } catch (error) { setNotice({ type: "error", text: `Could not create PDF: ${error.message}` }); }
  }
  const chartData = data?.series.reduce((result, item) => {
    const periodKey = item._id.period;
    const row = result.find((entry) => entry.period === periodKey) || { period: periodKey, income: 0, expense: 0 };
    row[item._id.type] = item.total;
    if (!result.includes(row)) result.push(row);
    return result;
  }, []) || [];
  return <div>
    <PageHeader eyebrow="Your financial story, made simple" title="Reports" description="Review monthly or yearly patterns and export a copy." action={<div className="flex gap-2"><button className="btn-secondary" onClick={csv} disabled={!data}><FileSpreadsheet size={16} /> CSV</button><button className="btn-primary" onClick={pdf} disabled={!data}><FileText size={16} /> PDF</button></div>} />
    <Notice message={notice} onClose={() => setNotice(null)} />
    <section className="card mb-5 flex flex-wrap items-end gap-3 p-4"><div><label className="label">Report period</label><select className="field min-w-36" value={period} onChange={(e) => setPeriod(e.target.value)}><option value="month">Monthly</option><option value="year">Yearly</option></select></div>{period === "month" && <div><label className="label">Month</label><select className="field min-w-40" value={month} onChange={(e) => setMonth(Number(e.target.value))}>{Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{new Date(2025, i, 1).toLocaleString(undefined, { month: "long" })}</option>)}</select></div>}<div><label className="label">Year</label><input className="field w-32" type="number" min="2000" max="2200" value={year} onChange={(e) => setYear(Number(e.target.value))} /></div><div className="ml-auto flex items-center gap-2 text-xs text-slate-400"><Download size={15} /> Up to 5,000 transactions per export</div></section>
    <div className="mb-5 grid gap-4 sm:grid-cols-3"><div className="card p-5"><p className="muted">Total income</p><p className="mt-2 text-2xl font-bold text-emerald-600">{money(income)}</p></div><div className="card p-5"><p className="muted">Total expenses</p><p className="mt-2 text-2xl font-bold text-rose-600">{money(expense)}</p></div><div className="card p-5"><p className="muted">Net balance</p><p className="mt-2 text-2xl font-bold">{money(income - expense)}</p></div></div>
    <div className="grid gap-5 xl:grid-cols-2"><section className="card p-5"><h2 className="font-bold text-slate-900 dark:text-white">Income and expenses</h2><p className="muted mt-1">Grouped by {period === "year" ? "month" : "day"}</p><div className="mt-4 h-[300px]">{chartData.length ? <ResponsiveContainer width="100%" height="100%"><BarChart data={chartData}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="period" tickLine={false} axisLine={false} /><YAxis tickFormatter={(value) => `$${value}`} tickLine={false} axisLine={false} /><Tooltip formatter={(value) => money(value)} /><Bar dataKey="income" fill="#34d399" radius={[4, 4, 0, 0]} /><Bar dataKey="expense" fill="#fb7185" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer> : <EmptyState title="No activity in this period" />}</div></section>
      <section className="card p-5"><h2 className="font-bold text-slate-900 dark:text-white">Expense breakdown</h2><p className="muted mt-1">By category</p><div className="mt-4 h-[300px]">{data?.categories.length ? <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data.categories} dataKey="total" nameKey="name" outerRadius={105} label>{data.categories.map((row) => <Cell key={row._id} fill={row.color} />)}</Pie><Tooltip formatter={(value) => money(value)} /></PieChart></ResponsiveContainer> : <EmptyState title="No expenses in this period" />}</div></section></div>
    <section className="card mt-5 overflow-hidden"><div className="border-b border-slate-100 p-5 dark:border-slate-800"><h2 className="font-bold text-slate-900 dark:text-white">Transactions</h2><p className="muted mt-1">{data?.transactions.length || 0} rows</p></div>{data?.transactions.length ? <div className="overflow-x-auto"><table className="w-full min-w-[600px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-400 dark:bg-slate-950"><tr><th className="px-5 py-3">Date</th><th className="px-5 py-3">Category</th><th className="px-5 py-3">Type</th><th className="px-5 py-3 text-right">Amount</th><th className="px-5 py-3">Note</th></tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800">{data.transactions.slice(0, 100).map((item) => <tr key={item._id}><td className="px-5 py-3">{new Date(item.date).toLocaleDateString()}</td><td className="px-5 py-3">{item.categoryId?.name || "Category"}</td><td className="px-5 py-3 capitalize">{item.type}</td><td className="px-5 py-3 text-right font-semibold">{money(item.amount)}</td><td className="px-5 py-3 text-slate-500">{item.note}</td></tr>)}</tbody></table></div> : <EmptyState title="No transactions for this period" />}</section>
  </div>;
}
