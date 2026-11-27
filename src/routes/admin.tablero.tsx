import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Download, Package } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Only, PageHeader, Panel } from "@/components/bits";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/brand";
import { exportExcel, exportPdf } from "@/lib/exports";
import { buildHistory, type StatRow } from "@/lib/history";
import { DAY } from "@/lib/rules";
import { ZONES, skillName, useDB, type DB } from "@/lib/store";

export const Route = createFileRoute("/admin/tablero")({
  head: () =>
    pageHead("Tablero de impacto", "Indicadores, tendencias de participación y bajas, e instrumentos más utilizados."),
  component: () => (
    <Only personas={["admin"]}>
      <Tablero />
    </Only>
  ),
});

type Period = "semana" | "mes" | "trimestre" | "anio";
const PERIODS: { id: Period; label: string; days: number }[] = [
  { id: "semana", label: "Semana", days: 7 },
  { id: "mes", label: "Mes", days: 30 },
  { id: "trimestre", label: "Trimestre", days: 90 },
  { id: "anio", label: "Año", days: 365 },
];

/** Filas a partir de lo que ocurre en la plataforma (se suman al historial de ejemplo). */
function liveRows(db: DB): StatRow[] {
  const base = { zone: "", skillId: "", instrumentId: "", instrQty: 0, participaciones: 0, bajas: 0, horas: 0, jornadas: 0 };
  const rows: StatRow[] = [];
  for (const i of db.inscripciones) {
    const j = db.jornadas.find((x) => x.id === i.jornadaId);
    if (!j) continue;
    const skillId = j.roles.find((r) => r.id === i.roleId)?.skillIds[0] ?? j.roles[0]?.skillIds[0] ?? "";
    if (i.status === "Completado")
      rows.push({ ...base, date: i.checkOutAt ?? j.end, zone: j.zone, skillId, participaciones: 1, horas: i.hours });
    if (i.status === "Rechazado" || i.status === "No presentado")
      rows.push({ ...base, date: Math.min(j.start, Date.now()), zone: j.zone, skillId, bajas: 1 });
  }
  for (const j of db.jornadas) {
    if (j.status !== "Finalizada") continue;
    const skillId = j.roles[0]?.skillIds[0] ?? "";
    rows.push({ ...base, date: j.end, zone: j.zone, skillId, jornadas: 1 });
    for (const it of j.items)
      rows.push({ ...base, date: j.end, zone: j.zone, skillId, instrumentId: it.instrumentId, instrQty: it.qty });
  }
  return rows;
}

const dm = new Intl.DateTimeFormat("es", { day: "numeric", month: "short" });
const my = new Intl.DateTimeFormat("es", { month: "short", year: "2-digit" });

function trend(rows: StatRow[], period: Period, days: number, now: number) {
  const out: { periodo: string; participaciones: number; bajas: number }[] = [];
  if (period === "anio") {
    const ref = new Date(now);
    const keys: string[] = [];
    for (let k = 11; k >= 0; k--) {
      const d = new Date(ref.getFullYear(), ref.getMonth() - k, 1);
      keys.push(`${d.getFullYear()}-${d.getMonth()}`);
      out.push({ periodo: my.format(d), participaciones: 0, bajas: 0 });
    }
    for (const r of rows) {
      const d = new Date(r.date);
      const b = out[keys.indexOf(`${d.getFullYear()}-${d.getMonth()}`)];
      if (b) {
        b.participaciones += r.participaciones;
        b.bajas += r.bajas;
      }
    }
    return out;
  }
  const size = period === "trimestre" ? 7 : 1;
  const n = Math.ceil(days / size);
  for (let k = n - 1; k >= 0; k--)
    out.push({ periodo: dm.format(now - (k + 1) * size * DAY + DAY), participaciones: 0, bajas: 0 });
  for (const r of rows) {
    const b = out[n - 1 - Math.floor((now - r.date) / (size * DAY))];
    if (b) {
      b.participaciones += r.participaciones;
      b.bajas += r.bajas;
    }
  }
  return out;
}

function Tablero() {
  const db = useDB();
  const [now] = useState(() => Date.now());
  const [period, setPeriod] = useState<Period>("anio");
  const [zone, setZone] = useState("");
  const [skill, setSkill] = useState("");
  const days = PERIODS.find((p) => p.id === period)!.days;

  const history = useMemo(
    () =>
      buildHistory(
        now,
        ZONES,
        db.skills.map((s) => s.id),
        db.instruments.map((x) => x.id),
      ),
    [now, db.skills, db.instruments],
  );
  const all = useMemo(() => [...history, ...liveRows(db)], [history, db]);
  const match = (r: StatRow) => (!zone || r.zone === zone) && (!skill || r.skillId === skill);
  const rows = all.filter((r) => match(r) && r.date > now - days * DAY);
  const monthStart = new Date(now);
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const sum = (list: StatRow[], k: "participaciones" | "bajas" | "horas" | "jornadas") => list.reduce((a, r) => a + r[k], 0);

  const series = trend(rows, period, days, now);
  const byZone = ZONES.map((z) => {
    const l = rows.filter((r) => r.zone === z);
    return { zona: z, participaciones: sum(l, "participaciones"), bajas: sum(l, "bajas") };
  });
  const bySkill = db.skills
    .map((s) => ({ id: s.id, n: sum(rows.filter((r) => r.skillId === s.id), "participaciones") }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n)
    .slice(0, 6);
  const instr = db.instruments
    .map((x) => {
      const l = rows.filter((r) => r.instrumentId === x.id);
      return { x, usos: l.length, unidades: l.reduce((a, r) => a + r.instrQty, 0) };
    })
    .filter((r) => r.usos > 0)
    .sort((a, b) => b.unidades - a.unidades);
  const maxSkill = bySkill[0]?.n ?? 1;
  const maxInstr = instr[0]?.unidades ?? 1;
  const active = db.volunteers.filter(
    (v) => v.hours > 0 || db.inscripciones.some((i) => i.volunteerId === v.id),
  ).length;
  const kpis: [string, string][] = [
    ["Voluntarios activos", String(active)],
    ["Horas del mes", Math.round(sum(all.filter((r) => match(r) && r.date >= monthStart.getTime()), "horas")).toLocaleString("es")],
    ["Jornadas realizadas", String(sum(rows, "jornadas"))],
    ["Instrumento más usado", instr[0]?.x.name ?? "—"],
  ];

  const instrTable = instr.map((r) => ({
    Instrumento: r.x.name,
    Categoría: r.x.category,
    Estado: r.x.status,
    "Veces usado": r.usos,
    Unidades: r.unidades,
  }));
  const trendTable = series.map((s) => ({ Periodo: s.periodo, Participaciones: s.participaciones, Bajas: s.bajas }));
  const exportBtns = (table: Record<string, string | number>[], name: string, title: string) => (
    <div className="flex gap-2">
      <Button size="sm" variant="outline" onClick={() => exportExcel(table, name)}>
        <Download className="size-4" /> Excel
      </Button>
      <Button size="sm" variant="outline" onClick={() => exportPdf(table, name, title)}>
        <Download className="size-4" /> PDF
      </Button>
    </div>
  );
  const axis = { fontSize: 11, fill: "var(--muted-foreground)" };
  const tip = { borderRadius: 12, border: "1px solid var(--border)", background: "var(--card)", fontSize: 12 };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tablero de impacto"
        subtitle="Se actualiza al instante con cada check-out, baja o jornada finalizada."
        actions={
          <>
            <div className="flex rounded-xl border bg-card p-0.5">
              {PERIODS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPeriod(p.id)}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium ${period === p.id ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <select aria-label="Zona" className="field w-40" value={zone} onChange={(e) => setZone(e.target.value)}>
              <option value="">Todas las zonas</option>
              {ZONES.map((z) => (
                <option key={z}>{z}</option>
              ))}
            </select>
            <select aria-label="Habilidad" className="field w-48" value={skill} onChange={(e) => setSkill(e.target.value)}>
              <option value="">Todas las habilidades</option>
              {db.skills.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(([label, value]) => (
          <div key={label} className="rounded-2xl border bg-card p-5 shadow-soft">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
            <p className="mt-1 font-display text-3xl font-semibold">{value}</p>
          </div>
        ))}
      </div>

      <Panel title="Participaciones y bajas" aside={exportBtns(trendTable, "tendencia-participacion", "Participaciones y bajas")}>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={series} margin={{ left: -16, right: 8, top: 8 }}>
              <CartesianGrid stroke="var(--border)" vertical={false} />
              <XAxis dataKey="periodo" tick={axis} tickLine={false} axisLine={false} minTickGap={24} />
              <YAxis tick={axis} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip contentStyle={tip} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="participaciones" name="Participaciones" stroke="var(--primary)" strokeWidth={2.5} dot={false} />
              <Line type="monotone" dataKey="bajas" name="Bajas" stroke="var(--clay)" strokeWidth={2.5} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Por zona">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byZone} margin={{ left: -16, right: 8, top: 8 }}>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="zona" tick={axis} tickLine={false} axisLine={false} />
                <YAxis tick={axis} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip contentStyle={tip} cursor={{ fill: "var(--muted)" }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="participaciones" name="Participaciones" fill="var(--primary)" radius={[6, 6, 0, 0]} />
                <Bar dataKey="bajas" name="Bajas" fill="var(--clay)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Habilidades más demandadas">
          {bySkill.length === 0 && <p className="text-sm text-muted-foreground">Sin datos en este periodo.</p>}
          <ul className="space-y-3 text-sm">
            {bySkill.map((s) => (
              <li key={s.id}>
                <div className="flex justify-between">
                  <span className="font-medium">{skillName(db, s.id)}</span>
                  <span className="text-muted-foreground">{s.n} participaciones</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-muted">
                  <div className="h-2 rounded-full bg-primary" style={{ width: `${(s.n / maxSkill) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <section className="rounded-2xl border-2 border-sun bg-card p-5 shadow-soft">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-sun text-sun-foreground">
              <Package className="size-5" />
            </span>
            <div>
              <h2 className="text-xl font-semibold">Instrumentos más utilizados</h2>
              <p className="text-sm text-muted-foreground">Para planear compras, mantenimiento e inventario.</p>
            </div>
          </div>
          {exportBtns(instrTable, "instrumentos-mas-usados", "Instrumentos más utilizados")}
        </div>
        {instr.length === 0 ? (
          <p className="text-sm text-muted-foreground">Sin uso de instrumentos en este periodo.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="py-2">Instrumento</th>
                  <th>Estado</th>
                  <th>Veces usado</th>
                  <th className="w-2/5">Unidades solicitadas</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {instr.map((r) => (
                  <tr key={r.x.id}>
                    <td className="py-2.5 font-medium">
                      {r.x.name}
                      <span className="block text-xs font-normal text-muted-foreground">{r.x.category}</span>
                    </td>
                    <td>
                      <Badge variant={r.x.status === "Operativo" ? "secondary" : "destructive"}>{r.x.status}</Badge>
                    </td>
                    <td>{r.usos}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <div className="h-2 flex-1 rounded-full bg-muted">
                          <div className="h-2 rounded-full bg-sun" style={{ width: `${(r.unidades / maxInstr) * 100}%` }} />
                        </div>
                        <span className="w-10 text-right font-semibold">{r.unidades}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
