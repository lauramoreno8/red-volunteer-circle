import { useState } from "react";
import { GripVertical } from "lucide-react";
import { toast } from "sonner";
import { RankBadge, StatusBadge } from "@/components/bits";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  actions,
  filled,
  rankOf,
  scoreOf,
  skillName,
  useDB,
  volById,
  waitlistOf,
  type Inscripcion,
  type Jornada,
} from "@/lib/store";

/** Tablero de asignación con arrastrar y soltar (HU-08). */
export function Board({ j, locked }: { j: Jornada; locked: boolean }) {
  const db = useDB();
  const [over, setOver] = useState<string | null>(null);
  const all = db.inscripciones.filter((i) => i.jornadaId === j.id);
  const wait = waitlistOf(db, j.id).map((x) => x.ins);
  const fresh = all
    .filter((i) => i.status === "Inscrito")
    .sort((a, b) => {
      const va = volById(db, a.volunteerId);
      const vb = volById(db, b.volunteerId);
      return (vb ? scoreOf(vb, db) : 0) - (va ? scoreOf(va, db) : 0);
    });
  const move = (insId: string, target: string) => {
    const err = actions.move(insId, target);
    if (err) toast.error(err);
  };

  const card = (i: Inscripcion, pos?: number) => {
    const v = volById(db, i.volunteerId);
    if (!v) return null;
    return (
      <div
        key={i.id}
        draggable={!locked}
        onDragStart={(e) => {
          e.dataTransfer.setData("text/plain", i.id);
          e.dataTransfer.effectAllowed = "move";
        }}
        className={cn("rounded-xl border bg-card p-3 text-sm shadow-soft", !locked && "cursor-grab active:cursor-grabbing")}
      >
        <div className="flex items-center gap-2">
          {!locked && <GripVertical className="size-4 shrink-0 text-muted-foreground" />}
          <span className="flex-1 font-semibold">
            {pos !== undefined && <span className="text-muted-foreground">{pos}. </span>}
            {v.name}
          </span>
          <RankBadge rank={rankOf(v, db)} />
        </div>
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">{v.hours.toFixed(1)} h</span>
          <StatusBadge status={i.status} />
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5" aria-label={`Habilidades de ${v.name}`}>
          {v.skills.length === 0 ? (
            <span className="text-xs text-muted-foreground">Sin habilidades registradas</span>
          ) : (
            v.skills.map((s) => (
              <Badge key={s} variant="secondary" className="max-w-full whitespace-normal break-words">
                {skillName(db, s)}
              </Badge>
            ))
          )}
        </div>
        {i.possibleReplacement && <p className="mt-1 text-xs font-semibold text-clay">Posible reemplazo (preavisado)</p>}
        {!locked && (
          <select
            aria-label={`Mover a ${v.name}`}
            className="field mt-2 h-8 text-xs"
            value=""
            onChange={(e) => e.target.value && move(i.id, e.target.value)}
          >
            <option value="">Mover a…</option>
            {j.roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
            <option value="espera">Lista de espera</option>
          </select>
        )}
      </div>
    );
  };

  const column = (id: string | null, title: string, sub: string, list: Inscripcion[], numbered = false) => (
    <div
      key={id ?? "inscritos"}
      onDragOver={(e) => {
        if (locked || !id) return;
        e.preventDefault();
        setOver(id);
      }}
      onDragLeave={() => setOver(null)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(null);
        const insId = e.dataTransfer.getData("text/plain");
        if (insId && id && !locked) move(insId, id);
      }}
      className={cn(
        "flex min-h-40 flex-col rounded-2xl border-2 border-dashed bg-muted/60 p-3 transition-colors",
        over === id && id ? "border-primary bg-accent" : "border-transparent",
      )}
    >
      <p className="font-semibold">{title}</p>
      <p className="mb-3 text-xs text-muted-foreground">{sub}</p>
      <div className="space-y-2">
        {list.length === 0 && <p className="py-4 text-center text-xs text-muted-foreground">Vacío</p>}
        {list.map((i, n) => card(i, numbered ? n + 1 : undefined))}
      </div>
    </div>
  );

  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {j.roles.map((r) =>
        column(
          r.id,
          `${r.name} · ${filled(db, j.id, r.id)}/${r.count}`,
          `Requiere: ${r.skillIds.map((s) => skillName(db, s)).join(", ")}`,
          all.filter((i) => i.roleId === r.id && (i.status === "Pendiente" || i.status === "Confirmado")),
        ),
      )}
      {column("espera", `Lista de espera · ${wait.length}`, "Ordenada por rango y horas acumuladas", wait, true)}
      {fresh.length > 0 && column(null, `Inscritos sin asignar · ${fresh.length}`, "Esperan la asignación automática", fresh)}
    </div>
  );
}
