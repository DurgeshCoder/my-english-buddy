"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BarChart3, BookOpenText, ChevronsUpDown, FileText, GraduationCap, LayoutDashboard, LogOut, Menu, Mic, Moon,
  Layers, ListOrdered, ScrollText, ShieldCheck, SlidersHorizontal, Sun, TrendingUp, Waypoints,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ShinyText } from "@/components/bits/shiny-text";

const GROUPS = [
  {
    label: "Analytics",
    items: [
      { href: "/admin", label: "Overview", icon: LayoutDashboard },
      { href: "/admin/funnel", label: "Level funnel", icon: TrendingUp },
      { href: "/admin/streams", label: "Stream stats", icon: Waypoints },
      { href: "/admin/pronunciation", label: "Pronunciation", icon: BarChart3 },
      { href: "/admin/speaking", label: "Speaking", icon: Mic },
    ],
  },
  {
    label: "Manage",
    items: [
      { href: "/admin/learners", label: "Learners", icon: GraduationCap },
      { href: "/admin/content", label: "Content", icon: BookOpenText },
      { href: "/admin/reports", label: "Reports", icon: FileText },
    ],
  },
  {
    label: "Settings",
    adminOnly: true,
    items: [
      { href: "/admin/settings/streams", label: "Streams", icon: Layers },
      { href: "/admin/settings/levels", label: "Levels", icon: ListOrdered },
      { href: "/admin/settings/app", label: "App settings", icon: SlidersHorizontal },
      { href: "/admin/users", label: "Admin users", icon: ShieldCheck },
      { href: "/admin/audit", label: "Audit log", icon: ScrollText },
    ],
  },
];

function Brand() {
  return (
    <div className="flex items-center gap-3 px-2">
      <div className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-fuchsia-500 text-white shadow-sm">
        <BookOpenText className="size-5" />
      </div>
      <div className="leading-tight">
        <div className="text-sm font-semibold"><ShinyText text="My English Buddy" /></div>
        <div className="text-xs text-muted-foreground">Admin</div>
      </div>
    </div>
  );
}

function NavLinks({ role, onNavigate }: { role: string; onNavigate?: () => void }) {
  const path = usePathname();
  return (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3">
      {GROUPS.filter((g) => !g.adminOnly || role === "admin").map((g) => (
        <div key={g.label}>
          <div className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70">{g.label}</div>
          <div className="space-y-0.5">
            {g.items.map((n) => {
              const active = n.href === "/admin" ? path === "/admin" : path.startsWith(n.href);
              const Icon = n.icon;
              return (
                <Link key={n.href} href={n.href} onClick={onNavigate}
                  className={cn(
                    "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                    active ? "bg-primary/10 font-medium text-primary" : "text-muted-foreground hover:bg-accent hover:text-foreground",
                  )}>
                  {active && <span className="absolute inset-y-1.5 left-0 w-1 rounded-full bg-primary" />}
                  <Icon className="size-4" />
                  {n.label}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

function useDarkMode() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem("meb-theme") : null;
    const on = saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.classList.toggle("dark", on);
    setDark(on);
  }, []);
  const toggle = () => {
    const on = !dark;
    setDark(on);
    document.documentElement.classList.toggle("dark", on);
    try { localStorage.setItem("meb-theme", on ? "dark" : "light"); } catch {}
  };
  return { dark, toggle };
}

function UserMenu({ email, role }: { email: string; role: string }) {
  const router = useRouter();
  const { dark, toggle } = useDarkMode();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-accent">
          <Avatar name={email} />
          <div className="min-w-0 flex-1 leading-tight">
            <div className="truncate text-sm font-medium">{email}</div>
            <div className="text-xs capitalize text-muted-foreground">{role}</div>
          </div>
          <ChevronsUpDown className="size-4 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" side="top" className="w-60">
        <DropdownMenuLabel className="flex items-center justify-between">Signed in <Badge variant="info" className="capitalize">{role}</Badge></DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={(e) => { e.preventDefault(); toggle(); }}>
          {dark ? <Sun /> : <Moon />} {dark ? "Light mode" : "Dark mode"}
        </DropdownMenuItem>
        <DropdownMenuItem
          className="text-destructive focus:text-destructive"
          onSelect={async () => {
            await fetch("/api/auth/sign-out", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
            router.replace("/admin/login");
          }}>
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Desktop sidebar + mobile top bar with a drawer menu. */
export function Nav({ role, email }: { role: string; email: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-5 border-r bg-sidebar py-5 lg:flex">
        <Brand />
        <NavLinks role={role} />
        <div className="border-t px-3 pt-3"><UserMenu email={email} role={role} /></div>
      </aside>

      <header className="sticky top-0 z-40 flex items-center justify-between border-b bg-background/80 px-4 py-3 backdrop-blur lg:hidden">
        <Brand />
        <Drawer direction="left" open={open} onOpenChange={setOpen}>
          <DrawerTrigger asChild>
            <Button variant="outline" size="icon" aria-label="Open menu"><Menu /></Button>
          </DrawerTrigger>
          <DrawerContent className="gap-5 py-5">
            <DrawerTitle className="sr-only">Menu</DrawerTitle>
            <Brand />
            <NavLinks role={role} onNavigate={() => setOpen(false)} />
            <div className="border-t px-3 pt-3"><UserMenu email={email} role={role} /></div>
          </DrawerContent>
        </Drawer>
      </header>
    </>
  );
}
