import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Empty, Stars, StatusBadge } from "@/components/bits";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ago, fmtTime } from "@/lib/format";
import { actions, useDB, volById, type Jornada, type Provider } from "@/lib/store";

/** Instrumentos vinculados a la jornada (HU-05). */
export function ItemsEditor({ j, locked }: { j: Jornada; locked: boolean }) {
  const db = useDB();
  const [add, setAdd] = useState("");
  const free = db.instruments.filter(
    (x) => x.active && x.status === "Operativo" && !j.items.some((it) => it.instrumentId === x.id),
  );
  const committed = (instrumentId: string) =>
    db.inscripciones.filter(
      (i) =>
        i.jornadaId === j.id &&
        (i.status === "Confirmado" || i.status === "Completado") &&
        i.commitments.includes(instrumentId),
    );
  const patch = (id: string, p: { qty?: number; provider?: Provider }) =>
    actions.setItems(
      j.id,
      j.items.map((it) => (it.instrumentId === id ? { ...it, ...p } : it)),
    );
  return (
    <div className="space-y-4">
      {j.items.length === 0 && <Empty>Aún no has vinculado instrumentos a esta jornada.</Empty>}
      {j.items.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="py-2">Instrumento</th>
                <th>Cantidad</th>
                <th>Lo provee</th>
                <th>Compromisos</th>
                <th />
              </tr>
            </thead>
            <tbody className="divide-y">
              {j.items.map((it) => {
                const x = db.instruments.find((y) => y.id === it.instrumentId);
                const c = committed(it.instrumentId);
                return (
                  <tr key={it.instrumentId}>
                    <td className="py-2 font-medium">
                      {x?.name ?? "—"}
                      <span className="block text-xs font-normal text-muted-foreground">{x?.category}</span>
                    </td>
                    <td>
                      <input
                        type="number"
                        min={1}
                        disabled={locked}
                        className="field w-20"
                        value={it.qty}
                        onChange={(e) => patch(it.instrumentId, { qty: Math.max(1, Number(e.target.value) || 1) })}
                      />
                    </td>
                    <td>
                      <select
                        disabled={locked}
                        className="field w-40"
                        value={it.provider}
                        onChange={(e) => patch(it.instrumentId, { provider: e.target.value as Provider })}
                      >
                        <option>Organización</option>
                        <option>Voluntario</option>
                      </select>
                    </td>
                    <td className="text-xs text-muted-foreground">
                      {it.provider === "Organización"
                        ? "—"
                        : c.length === 0
                          ? "Nadie se ha comprometido"
                          : c.map((i) => volById(db, i.volunteerId)?.name).join(", ")}
                    </td>
                    <td className="text-right">
                      {!locked && (
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Quitar"
                          onClick={() => actions.setItems(j.id, j.items.filter((y) => y.instrumentId !== it.instrumentId))}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {!locked && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-muted p-3">
          <select className="field w-64" value={add} onChange={(e) => setAdd(e.target.value)}>
            <option value="">Elegir del catálogo…</option>
            {free.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name} ({x.category})
              </option>
            ))}
          </select>
          <Button
            size="sm"
            variant="secondary"
            disabled={!add}
            onClick={() => {
              actions.setItems(j.id, [...j.items, { instrumentId: add, qty: 1, provider: "Organización" }]);
              setAdd("");
            }}
          >
            <Plus className="size-4" /> Vincular
          </Button>
          <span className="text-xs text-muted-foreground">Solo aparecen instrumentos activos y operativos.</span>
        </div>
      )}
    </div>
  );
}

/** Asistencia en tiempo real, alertas e inasistencias (HU-10, HU-12). */
export function Attendance({ j }: { j: Jornada }) {
  const db = useDB();
  const rows = db.inscripciones.filter(
    (i) => i.jornadaId === j.id && i.roleId && ["Pendiente", "Confirmado", "Completado", "No presentado"].includes(i.status),
  );
  if (rows.length === 0) return <Empty>Aún no hay voluntarios asignados a esta jornada.</Empty>;
  return (
    <ul className="divide-y">
      {rows.map((i) => {
        const v = volById(db, i.volunteerId);
        const role = j.roles.find((r) => r.id === i.roleId);
        const waiting = i.status === "Confirmado" && !i.checkIn;
        return (
          <li key={i.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
            <div className="min-w-48 flex-1">
              <p className="font-semibold">{v?.name}</p>
              <p className="text-xs text-muted-foreground">{role?.name}</p>
            </div>
            <div className="min-w-56 flex-1 text-xs text-muted-foreground">
              {i.checkIn ? (
                <>
                  Llegada {fmtTime(i.checkIn.at)} · {i.checkIn.lat.toFixed(5)}, {i.checkIn.lng.toFixed(5)}
                  {i.checkOutAt && ` · Salida ${fmtTime(i.checkOutAt)} · ${i.hours} h`}
                </>
              ) : waiting && i.alerted ? (
                <span className="font-semibold text-clay">30 min sin check-in: contáctalo</span>
              ) : waiting && i.preaviso ? (
                <span className="font-semibold text-clay">15 min sin check-in: reemplazos preavisados</span>
              ) : (
                "Sin check-in"
              )}
              {i.contactNote && <span className="block">{i.contactNote}</span>}
            </div>
            {!waiting && <StatusBadge status={i.status} />}
            {waiting && i.alerted && (
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    actions.contact(i.id, "camino");
                    toast.success("Gestión registrada; no se libera el cupo.");
                  }}
                >
                  Va en camino
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => {
                    actions.contact(i.id, "inasistencia");
                    toast.success("Marcado como «No presentado»; se avisó al siguiente en lista de espera.");
                  }}
                >
                  Confirmó inasistencia
                </Button>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Calificación de desempeño y resultados de la encuesta (HU-13). */
export function Evaluation({ j }: { j: Jornada }) {
  const db = useDB();
  if (j.status !== "Finalizada")
    return <Empty>La calificación y la encuesta se habilitan cuando la jornada finaliza.</Empty>;
  const done = db.inscripciones.filter((i) => i.jornadaId === j.id && i.status === "Completado");
  const pending = done.filter((i) => i.rating === null).length;
  const surveys = db.surveys.filter((s) => s.jornadaId === j.id);
  const avg = (k: "organizacion" | "comunicacion" | "logistica") =>
    surveys.length ? surveys.reduce((a, s) => a + s[k], 0) / surveys.length : 0;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div>
        <h3 className="text-lg font-semibold">Desempeño de los voluntarios</h3>
        {pending > 0 ? (
          <p className="mt-1 text-sm font-semibold text-clay">
            Te falta calificar a {pending} voluntario(s). La calificación es obligatoria.
          </p>
        ) : (
          <p className="mt-1 text-sm text-muted-foreground">Todos los voluntarios están calificados.</p>
        )}
        <ul className="mt-3 divide-y">
          {done.length === 0 && <li className="py-3 text-sm text-muted-foreground">Ningún voluntario completó la jornada.</li>}
          {done.map((i) => (
            <li key={i.id} className="flex items-center justify-between gap-3 py-3 text-sm">
              <div>
                <p className="font-semibold">{volById(db, i.volunteerId)?.name}</p>
                <p className="text-xs text-muted-foreground">
                  {j.roles.find((r) => r.id === i.roleId)?.name} · {i.hours} h
                </p>
              </div>
              <Stars value={i.rating ?? 0} size={22} onChange={(n) => actions.rate(i.id, n)} />
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h3 className="text-lg font-semibold">Encuesta de satisfacción</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          {surveys.length} de {done.length} voluntarios han respondido.
        </p>
        {surveys.length > 0 && (
          <>
            <div className="mt-3 grid grid-cols-3 gap-3">
              {(
                [
                  ["organizacion", "Organización"],
                  ["comunicacion", "Comunicación"],
                  ["logistica", "Logística"],
                ] as const
              ).map(([k, label]) => (
                <div key={k} className="rounded-xl bg-muted p-3">
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="font-display text-2xl font-semibold">{avg(k).toFixed(1)}</p>
                </div>
              ))}
            </div>
            <ul className="mt-3 space-y-2 text-sm">
              {surveys
                .filter((s) => s.comment)
                .map((s) => (
                  <li key={s.id} className="rounded-xl border p-3 italic text-muted-foreground">
                    «{s.comment}»
                  </li>
                ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}

const kindLabel: Record<string, string> = {
  asignacion: "Asignación",
  asistencia: "Asistencia",
  incidencia: "Incidencia",
  ciclo: "Ciclo de vida",
  confirmacion: "Confirmación",
  rango: "Rango",
};
export function AuditLog({ jornadaId }: { jornadaId: string }) {
  const db = useDB();
  const list = db.audit.filter((a) => a.jornadaId === jornadaId);
  if (list.length === 0) return <Empty>Sin movimientos registrados.</Empty>;
  return (
    <ul className="divide-y text-sm">
      {list.map((a) => (
        <li key={a.id} className="flex items-start gap-3 py-2.5">
          <Badge variant={a.kind === "incidencia" ? "destructive" : "secondary"} className="shrink-0">
            {kindLabel[a.kind]}
          </Badge>
          <span className="flex-1">{a.text}</span>
          <span className="shrink-0 text-xs text-muted-foreground">{ago(a.at)}</span>
        </li>
      ))}
    </ul>
  );
}
