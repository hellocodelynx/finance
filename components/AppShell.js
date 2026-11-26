"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LayoutDashboard, ReceiptText, WalletCards, ChartNoAxesCombined, Sparkles, ShieldCheck, Menu, X, LogOut, Bell, ChevronLeft, ChevronRight } from "lucide-react";
import ThemeToggle from "./ThemeToggle";

const links = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/transactions", label: "Transactions", icon: ReceiptText },
  { href: "/budgets", label: "Budgets", icon: WalletCards },
  { href: "/reports", label: "Reports", icon: ChartNoAxesCombined },
  { href: "/analytics", label: "Forecasts", icon: Sparkles }
];

export default function AppShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    fetch("/api/auth/me").then((response) => response.json()).then((result) => {
      if (result.success) setUser(result.data);
    });
    fetch("/api/alerts?unread=true").then((response) => response.json()).then((result) => {
      if (result.success) setUnread(result.data.unread);
    });
  }, [pathname]);
  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }
  const nav = (
    <>
      <div className="flex h-[76px] items-center gap-3 px-5">
        <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-lg font-bold text-white shadow-md">L</div>
        {!collapsed && <div><p className="font-bold leading-5 text-slate-900 dark:text-white">Lumen</p><p className="text-[11px] text-slate-400">PERSONAL FINANCE</p></div>}
      </div>
      <div className="px-3 pt-5">
        <p className={`mb-3 px-3 text-[10px] font-bold uppercase tracking-[.18em] text-slate-400 ${collapsed ? "hidden" : ""}`}>Workspace</p>
        <nav className="space-y-1">
          {links.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return <Link key={href} href={href} title={collapsed ? label : undefined} onClick={() => setMobileOpen(false)} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${active ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"}`}><Icon size={18} />{!collapsed && label}</Link>;
          })}
          {user?.role === "admin" && <Link href="/admin" title={collapsed ? "Admin" : undefined} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${pathname.startsWith("/admin") ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300" : "text-slate-500 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800"}`}><ShieldCheck size={18} />{!collapsed && "Admin panel"}</Link>}
        </nav>
      </div>
      <div className="mt-auto p-3">
        {!collapsed && <div className="mb-3 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 p-4 text-white"><Sparkles size={18} /><p className="mt-3 text-sm font-semibold">Spend with clarity</p><p className="mt-1 text-xs text-indigo-100">See what is next, not just what is spent.</p></div>}
        <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-500 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800"><LogOut size={18} />{!collapsed && "Sign out"}</button>
      </div>
    </>
  );
  return (
    <div className="min-h-screen">
      <aside className={`fixed inset-y-0 left-0 z-30 hidden border-r border-slate-100 bg-white transition-all dark:border-slate-800 dark:bg-slate-900 lg:flex lg:flex-col ${collapsed ? "w-[76px]" : "w-[250px]"}`}>
        {nav}
        <button onClick={() => setCollapsed(!collapsed)} className="absolute -right-3 top-20 grid h-7 w-7 place-items-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm dark:border-slate-700 dark:bg-slate-900">{collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}</button>
      </aside>
      <AnimatePresence>{mobileOpen && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden" onClick={() => setMobileOpen(false)}><motion.aside initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} onClick={(event) => event.stopPropagation()} className="flex h-full w-[270px] flex-col bg-white dark:bg-slate-900">{nav}</motion.aside></motion.div>}</AnimatePresence>
      <div className={`min-h-screen transition-[padding] ${collapsed ? "lg:pl-[76px]" : "lg:pl-[250px]"}`}>
        <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-slate-100 bg-white/90 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/90 sm:px-7">
          <div className="flex items-center gap-3"><button className="btn-secondary !p-2 lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu size={18} /></button><div className="hidden text-sm text-slate-400 sm:block">Good to see you, <span className="font-semibold text-slate-700 dark:text-slate-200">{user?.name?.split(" ")[0] || "there"}</span></div></div>
          <div className="flex items-center gap-3"><Link href="/dashboard#alerts" className="relative btn-secondary !rounded-full !p-2.5" aria-label="Alerts"><Bell size={17} />{unread > 0 && <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">{unread}</span>}</Link><ThemeToggle /><div className="hidden h-9 w-9 place-items-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 sm:grid">{user?.name?.[0]?.toUpperCase() || "U"}</div></div>
        </header>
        <main className="mx-auto max-w-[1500px] px-4 py-7 sm:px-7"><AnimatePresence mode="wait"><motion.div key={pathname} initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: .22 }}>{children}</motion.div></AnimatePresence></main>
      </div>
    </div>
  );
}
