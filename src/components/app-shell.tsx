import { useEffect, useState, type ReactNode } from "react";
import { Link, type LinkProps } from "@tanstack/react-router";
import {
  Award,
  BarChart3,
  Bell,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  HandHeart,
  Home,
  Package,
  RotateCcw,
  Tags,
  UserRound,
  Users,
} from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { BRAND } from "@/lib/brand";
import { ago } from "@/lib/format";
import { INSTRUMENT_PERSONAS, notificationRecipients } from "@/lib/rules";
import { actions, resetDemo, tick, useDB, type Persona } from "@/lib/store";
import { cn } from "@/lib/utils";

type NavItem = { to: NonNullable<LinkProps["to"]>; label: string; icon: typeof Home };
const NAV: Record<Persona, NavItem[]> = {
  voluntario: [
    { to: "/", label: "Inicio", icon: Home },
    { to: "/jornadas", label: "Jornadas", icon: CalendarDays },
    { to: "/mis-jornadas", label: "Mis jornadas", icon: ClipboardCheck },
    { to: "/perfil", label: "Mi perfil", icon: UserRound },
    { to: "/voluntarios", label: "Comunidad", icon: Users },
  ],
  coordinador: [
    { to: "/", label: "Inicio", icon: Home },
    { to: "/coordinacion", label: "Coordinación", icon: ClipboardList },
    { to: "/instrumentos", label: "Instrumentos", icon: Package },
    { to: "/voluntarios", label: "Voluntarios", icon: Users },
  ],
  admin: [
    { to: "/", label: "Inicio", icon: Home },
    { to: "/admin/tablero", label: "Tablero de impacto", icon: BarChart3 },
    { to: "/admin/habilidades", label: "Habilidades", icon: Tags },
    { to: "/admin/horas", label: "Horas y rangos", icon: Award },
    { to: "/voluntarios", label: "Voluntarios", icon: Users },
  ],
};
const PERSONAS: { id: Persona; label: string }[] = [
  { id: "voluntario", label: "Voluntario" },
  { id: "coordinador", label: "Coordinador" },
  { id: "admin", label: "Administrador" },
];

function Notifs() {
  const db = useDB();
  const { persona, volunteerId } = db.session;
  const to = notificationRecipients(persona, volunteerId);
  const list = db.notifs.filter((n) => to.includes(n.to)).slice(0, 25);
  const unread = list.filter((n) => !n.read).length;
  if (to.length === 0) return null;
  return (
    <Popover onOpenChange={(o) => !o && unread > 0 && actions.readNotifs(to)}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="icon" className="relative" aria-label="Notificaciones">
          <Bell className="size-4" />
          {unread > 0 && (
            <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-clay text-[10px] font-bold text-clay-foreground">
              {unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <p className="border-b px-4 py-3 font-display text-lg font-semibold">Notificaciones</p>
        <div className="max-h-96 overflow-y-auto">
          {list.length === 0 && <p className="p-4 text-sm text-muted-foreground">Sin novedades.</p>}
          {list.map((n) => (
            <div key={n.id} className={cn("border-b px-4 py-3 text-sm last:border-0", !n.read && "bg-accent/50")}>
              <p className={cn(n.urgent && "font-semibold text-clay")}>{n.text}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{ago(n.at)}</p>
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const db = useDB();
  useEffect(() => {
    setMounted(true);
    tick();
    const t = setInterval(() => tick(), 15_000);
    return () => clearInterval(t);
  }, []);
  if (!mounted)
    return (
      <div className="grid min-h-screen place-items-center bg-background text-muted-foreground">
        Cargando {BRAND}…
      </div>
    );
  const { persona, volunteerId } = db.session;
  const nav = NAV[persona].filter((n) => n.to !== "/instrumentos" || INSTRUMENT_PERSONAS.some((p) => p === persona));
  const linkCls =
    "flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[status=active]:bg-sidebar-primary data-[status=active]:text-sidebar-primary-foreground";
  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="bg-sidebar text-sidebar-foreground lg:sticky lg:top-0 lg:h-screen">
        <div className="flex items-center gap-2 px-5 pb-2 pt-5">
          <span className="grid size-9 place-items-center rounded-xl bg-sidebar-primary text-sidebar-primary-foreground">
            <HandHeart className="size-5" />
          </span>
          <span className="font-display text-2xl font-semibold">{BRAND}</span>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 py-3 lg:flex-col">
          {nav.map((n) => (
            <Link key={n.label} to={n.to} className={linkCls} activeOptions={{ exact: n.to === "/" }}>
              <n.icon className="size-4" />
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="hidden px-5 pt-4 text-xs text-sidebar-foreground/60 lg:block">
          Datos de ejemplo guardados en este navegador.
          <button className="mt-2 flex items-center gap-1.5 underline underline-offset-2" onClick={resetDemo}>
            <RotateCcw className="size-3" /> Reiniciar demo
          </button>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b bg-background/90 px-4 py-3 backdrop-blur md:px-8">
          <div className="flex items-center gap-2">
            <span className="hidden text-xs font-semibold uppercase tracking-wide text-muted-foreground sm:inline">Ver como</span>
            <div className="flex rounded-xl border bg-card p-0.5">
              {PERSONAS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => actions.setSession({ persona: p.id })}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                    persona === p.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {persona === "voluntario" && (
              <select
                aria-label="Voluntario activo"
                className="field w-44"
                value={volunteerId}
                onChange={(e) => actions.setSession({ volunteerId: e.target.value })}
              >
                {db.volunteers.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            )}
            <Notifs />
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8 md:px-8">{children}</main>
      </div>
    </div>
  );
}
