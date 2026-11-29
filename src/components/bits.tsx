import { useState, type ReactNode } from "react";
import { Award, Clock, Mail, MapPin, Phone, Plus, Star, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  DAYS,
  actions,
  avgRating,
  rankOf,
  skillName,
  uid,
  useDB,
  type Avail,
  type IStatus,
  type JStatus,
  type Persona,
  type Volunteer,
} from "@/lib/store";
import type { Rank } from "@/lib/rules";

export function PageHeader({ title, subtitle, actions: a }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-3xl font-semibold text-foreground md:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {a && <div className="flex flex-wrap gap-2">{a}</div>}
    </div>
  );
}

export function Panel({ title, children, className, aside }: { title?: string; children: ReactNode; className?: string; aside?: ReactNode }) {
  return (
    <section className={cn("rounded-2xl border bg-card p-5 shadow-soft", className)}>
      {(title || aside) && (
        <div className="mb-4 flex items-center justify-between gap-2">
          {title && <h2 className="text-xl font-semibold">{title}</h2>}
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

const rankCls: Record<Rank, string> = {
  Novato: "bg-secondary text-secondary-foreground",
  Experto: "bg-sun text-sun-foreground",
  Líder: "bg-clay text-clay-foreground",
};
export function RankBadge({ rank }: { rank: Rank }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold", rankCls[rank])}>
      <Award className="size-3" />
      {rank}
    </span>
  );
}

const statusCls: Record<string, string> = {
  Borrador: "bg-muted text-muted-foreground",
  Publicada: "bg-success text-success-foreground",
  Cancelada: "bg-destructive text-destructive-foreground",
  Finalizada: "bg-deep text-primary-foreground",
  Inscrito: "bg-muted text-muted-foreground",
  Pendiente: "bg-sun text-sun-foreground",
  Confirmado: "bg-success text-success-foreground",
  Rechazado: "bg-destructive text-destructive-foreground",
  "En espera": "bg-secondary text-secondary-foreground",
  "No presentado": "bg-destructive text-destructive-foreground",
  Completado: "bg-deep text-primary-foreground",
};
export function StatusBadge({ status }: { status: JStatus | IStatus }) {
  return (
    <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-semibold", statusCls[status])}>
      {status}
    </span>
  );
}

export function Stars({ value, onChange, size = 16 }: { value: number; onChange?: (n: number) => void; size?: number }) {
  return (
    <span className="inline-flex gap-0.5" role={onChange ? "radiogroup" : "img"} aria-label={`${value} de 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={!onChange}
          aria-label={`${n} estrellas`}
          onClick={() => onChange?.(n)}
          className={cn(onChange && "cursor-pointer transition-transform hover:scale-110")}
        >
          <Star
            style={{ width: size, height: size }}
            className={n <= Math.round(value) ? "fill-sun text-sun" : "text-border"}
          />
        </button>
      ))}
    </span>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">{children}</div>
  );
}

export function Field({ label, children, error, hint }: { label: string; children: ReactNode; error?: string | undefined; hint?: string }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && <p className="text-xs font-medium text-destructive">{error}</p>}
    </div>
  );
}

/** Selector de chips con tope máximo. */
export function ChipPicker({
  options,
  value,
  onChange,
  max,
}: {
  options: { id: string; label: string; group?: string }[];
  value: string[];
  onChange: (v: string[]) => void;
  max?: number;
}) {
  const groups = [...new Set(options.map((o) => o.group ?? ""))];
  const full = max !== undefined && value.length >= max;
  return (
    <div className="space-y-3">
      {groups.map((g) => (
        <div key={g}>
          {g && <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{g}</p>}
          <div className="flex flex-wrap gap-2">
            {options
              .filter((o) => (o.group ?? "") === g)
              .map((o) => {
                const on = value.includes(o.id);
                return (
                  <button
                    key={o.id}
                    type="button"
                    className="chip"
                    data-on={on}
                    disabled={!on && full}
                    onClick={() => onChange(on ? value.filter((x) => x !== o.id) : [...value, o.id])}
                  >
                    {o.label}
                  </button>
                );
              })}
          </div>
        </div>
      ))}
      {max !== undefined && (
        <p className="text-xs text-muted-foreground">
          {value.length} de {max} seleccionadas
        </p>
      )}
    </div>
  );
}

export function useSkillOptions(keep: string[] = []) {
  const db = useDB();
  return db.skills
    .filter((s) => s.active || keep.includes(s.id))
    .map((s) => ({
      id: s.id,
      label: s.name,
      group: db.categories.find((c) => c.id === s.categoryId)?.name ?? "Otras",
    }));
}

export const availLabel = (a: Avail) =>
  a.type === "recurrente"
    ? `${DAYS[a.day]}s · ${a.from}–${a.to}`
    : `${new Date(`${a.date}T12:00`).toLocaleDateString("es", { day: "numeric", month: "short" })} · ${a.from}–${a.to}`;

export function AvailabilityEditor({ value, onChange, onlyPuntual }: { value: Avail[]; onChange: (v: Avail[]) => void; onlyPuntual?: boolean }) {
  const [draft, setDraft] = useState<Avail>({
    id: "",
    type: onlyPuntual ? "puntual" : "recurrente",
    day: 6,
    date: "",
    from: "09:00",
    to: "13:00",
  });
  const valid = draft.from < draft.to && (draft.type === "recurrente" || draft.date !== "");
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {value.length === 0 && <span className="text-sm text-muted-foreground">Aún no agregas horarios.</span>}
        {value.map((a) => (
          <span key={a.id} className="chip cursor-default" data-on={a.type === "recurrente"}>
            {availLabel(a)}
            {(!onlyPuntual || a.type === "puntual") && (
              <button type="button" aria-label="Quitar" onClick={() => onChange(value.filter((x) => x.id !== a.id))}>
                <Trash2 className="size-3.5" />
              </button>
            )}
          </span>
        ))}
      </div>
      <div className="flex flex-wrap items-end gap-2 rounded-xl bg-muted p-3">
        {!onlyPuntual && (
          <select
            className="field w-auto"
            value={draft.type}
            onChange={(e) => setDraft({ ...draft, type: e.target.value as Avail["type"] })}
          >
            <option value="recurrente">Recurrente</option>
            <option value="puntual">Puntual</option>
          </select>
        )}
        {draft.type === "recurrente" ? (
          <select className="field w-auto" value={draft.day} onChange={(e) => setDraft({ ...draft, day: Number(e.target.value) })}>
            {DAYS.map((d, i) => (
              <option key={d} value={i}>
                {d}s
              </option>
            ))}
          </select>
        ) : (
          <input type="date" className="field w-auto" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} />
        )}
        <input type="time" className="field w-auto" value={draft.from} onChange={(e) => setDraft({ ...draft, from: e.target.value })} />
        <span className="pb-2 text-sm text-muted-foreground">a</span>
        <input type="time" className="field w-auto" value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value })} />
        <Button type="button" size="sm" variant="secondary" disabled={!valid} onClick={() => onChange([...value, { ...draft, id: uid() }])}>
          <Plus className="size-4" /> Agregar
        </Button>
      </div>
    </div>
  );
}

/** `reveal` muestra el contacto aunque el voluntario lo haya ocultado (solo vista de administración). */
export function PublicProfile({ v, compact, reveal }: { v: Volunteer; compact?: boolean; reveal?: boolean }) {
  const db = useDB();
  const avg = avgRating(v);
  const initials = v.name
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0])
    .join("");
  return (
    <div className="overflow-hidden rounded-2xl border bg-card shadow-soft">
      <div className="bg-hero h-16" />
      <div className="-mt-8 px-5 pb-5">
        <div className="grid size-16 place-items-center rounded-2xl border-4 border-card bg-sun font-display text-xl font-semibold text-sun-foreground">
          {initials}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <h3 className="text-xl font-semibold">{v.name}</h3>
          <RankBadge rank={rankOf(v, db)} />
        </div>
        <p className="flex items-center gap-1 text-sm text-muted-foreground">
          <MapPin className="size-3.5" /> Zona {v.zone}
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-muted p-3">
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="size-3.5" /> Horas acumuladas
            </p>
            <p className="font-display text-2xl font-semibold">{v.hours.toFixed(1)}</p>
          </div>
          <div className="rounded-xl bg-muted p-3">
            <p className="text-xs text-muted-foreground">Calificación promedio</p>
            <p className="flex items-center gap-2 font-display text-2xl font-semibold">
              {avg ? avg.toFixed(1) : "—"} <Stars value={avg} size={13} />
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {v.skills.map((s) => (
            <Badge key={s} variant="secondary">
              {skillName(db, s)}
            </Badge>
          ))}
        </div>
        {!compact && (
          <div className="mt-4 space-y-1 text-sm">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Mail className="size-4 shrink-0" /> {v.hideEmail && !reveal ? "Correo oculto" : v.email}
              {v.hideEmail && reveal && <Badge variant="outline">Oculto al público</Badge>}
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Phone className="size-4 shrink-0" /> {v.hidePhone && !reveal ? "Teléfono oculto" : v.phone}
              {v.hidePhone && reveal && <Badge variant="outline">Oculto al público</Badge>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const personaLabel: Record<Persona, string> = {
  voluntario: "voluntarios",
  coordinador: "coordinadores",
  admin: "administradores",
};
export function Only({ personas, children }: { personas: Persona[]; children: ReactNode }) {
  const db = useDB();
  if (personas.includes(db.session.persona)) return <>{children}</>;
  const first = personas[0]!;
  return (
    <div className="mx-auto max-w-md rounded-2xl border bg-card p-8 text-center shadow-soft">
      <h2 className="text-2xl font-semibold">Sección para {personas.map((p) => personaLabel[p]).join(" y ")}</h2>
      <p className="mt-2 text-sm text-muted-foreground">Cambia la vista para entrar a esta sección.</p>
      <Button className="mt-5" onClick={() => actions.setSession({ persona: first })}>
        Ver como {first}
      </Button>
    </div>
  );
}
