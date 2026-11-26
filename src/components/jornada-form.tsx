import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ChipPicker, Field, useSkillOptions } from "@/components/bits";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toInput } from "@/lib/format";
import { DAY, HOUR, jornadaErrors } from "@/lib/rules";
import { ZONES, actions, requiredTotal, uid, type Jornada, type Role } from "@/lib/store";

// Punto de referencia por zona mientras no haya geocodificación de direcciones.
const ZONE_POINT: Record<string, { lat: number; lng: number }> = {
  Norte: { lat: 4.7012, lng: -74.0921 },
  Centro: { lat: 4.6486, lng: -74.0628 },
  Sur: { lat: 4.5791, lng: -74.1302 },
  Oriente: { lat: 4.6701, lng: -74.0402 },
  Occidente: { lat: 4.6447, lng: -74.1549 },
};

export function JornadaForm({ initial, onSaved }: { initial?: Jornada; onSaved: (id: string) => void }) {
  const skills = useSkillOptions(initial?.roles.flatMap((r) => r.skillIds) ?? []);
  const [f, setF] = useState(() => {
    const d = new Date(Date.now() + 7 * DAY);
    d.setHours(9, 0, 0, 0);
    const start = initial?.start ?? d.getTime();
    return {
      title: initial?.title ?? "",
      description: initial?.description ?? "",
      start: toInput(start),
      end: toInput(initial?.end ?? start + 4 * HOUR),
      address: initial?.address ?? "",
      zone: initial?.zone ?? "Centro",
      capacity: String(initial?.capacity ?? 50),
      nocturna: initial?.nocturna ?? false,
      feriado: initial?.feriado ?? false,
      riesgo: initial?.riesgo ?? false,
    };
  });
  const [roles, setRoles] = useState<Role[]>(
    () => initial?.roles ?? [{ id: uid(), name: "", skillIds: [], count: 1 }],
  );
  const [errors, setErrors] = useState<string[]>([]);
  const setRole = (id: string, patch: Partial<Role>) =>
    setRoles(roles.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  const save = () => {
    const start = new Date(f.start).getTime();
    const end = new Date(f.end).getTime();
    const capacity = Number(f.capacity);
    const errs = jornadaErrors({ title: f.title, address: f.address, start, end, capacity, roles }, Date.now());
    setErrors(errs);
    if (errs.length) return;
    const p =
      initial && initial.zone === f.zone
        ? { lat: initial.lat, lng: initial.lng }
        : (ZONE_POINT[f.zone] ?? ZONE_POINT["Centro"]!);
    const j: Jornada = {
      id: initial?.id ?? uid(),
      title: f.title.trim(),
      description: f.description.trim(),
      start,
      end,
      address: f.address.trim(),
      lat: p.lat,
      lng: p.lng,
      zone: f.zone,
      capacity,
      nocturna: f.nocturna,
      feriado: f.feriado,
      riesgo: f.riesgo,
      status: "Borrador",
      closeAt: null,
      algoRun: false,
      roles: roles.map((r) => ({ ...r, name: r.name.trim() })),
      items: initial?.items ?? [],
    };
    actions.saveJornada(j);
    toast.success(initial ? "Cambios guardados" : "Jornada creada como borrador");
    onSaved(j.id);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Título">
          <Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Ej. Jornada de vacunación" />
        </Field>
        <Field label="Aforo (personas)">
          <Input type="number" min={1} value={f.capacity} onChange={(e) => setF({ ...f, capacity: e.target.value })} />
        </Field>
        <div className="md:col-span-2">
          <Field label="Descripción">
            <Textarea value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
          </Field>
        </div>
        <Field label="Inicio" hint="Debe ser una fecha y hora futuras.">
          <input type="datetime-local" className="field" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} />
        </Field>
        <Field label="Fin">
          <input type="datetime-local" className="field" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} />
        </Field>
        <Field label="Dirección">
          <Input value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} placeholder="Ej. Cra 12 # 45-10" />
        </Field>
        <Field label="Zona">
          <select className="field" value={f.zone} onChange={(e) => setF({ ...f, zone: e.target.value })}>
            {ZONES.map((z) => (
              <option key={z}>{z}</option>
            ))}
          </select>
        </Field>
        <div className="md:col-span-2">
          <Field label="Tipo de jornada" hint="Estas condiciones aumentan las horas que se reconocen al voluntario.">
            <div className="flex flex-wrap gap-5 text-sm">
              {(
                [
                  ["nocturna", "Nocturna"],
                  ["feriado", "Feriado"],
                  ["riesgo", "Zona de riesgo"],
                ] as const
              ).map(([k, label]) => (
                <label key={k} className="flex items-center gap-2">
                  <Checkbox checked={f[k]} onCheckedChange={(c) => setF({ ...f, [k]: c === true })} /> {label}
                </label>
              ))}
            </div>
          </Field>
        </div>
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-lg font-semibold">Roles requeridos</h3>
          <Badge variant="secondary">{requiredTotal({ roles })} voluntarios en total</Badge>
        </div>
        <div className="space-y-3">
          {roles.map((r) => (
            <div key={r.id} className="rounded-xl bg-muted p-4">
              <div className="flex flex-wrap items-end gap-3">
                <div className="min-w-48 flex-1">
                  <Field label="Nombre del rol">
                    <Input className="bg-card" value={r.name} onChange={(e) => setRole(r.id, { name: e.target.value })} />
                  </Field>
                </div>
                <div className="w-28">
                  <Field label="Voluntarios">
                    <Input
                      className="bg-card"
                      type="number"
                      min={1}
                      value={r.count}
                      onChange={(e) => setRole(r.id, { count: Number(e.target.value) })}
                    />
                  </Field>
                </div>
                <Button variant="outline" size="icon" aria-label="Quitar rol" onClick={() => setRoles(roles.filter((x) => x.id !== r.id))}>
                  <Trash2 className="size-4" />
                </Button>
              </div>
              <p className="mb-2 mt-3 text-sm font-medium">Habilidades obligatorias (al menos una)</p>
              <ChipPicker options={skills} value={r.skillIds} onChange={(v) => setRole(r.id, { skillIds: v })} />
            </div>
          ))}
        </div>
        <Button
          className="mt-3"
          variant="secondary"
          size="sm"
          onClick={() => setRoles([...roles, { id: uid(), name: "", skillIds: [], count: 1 }])}
        >
          <Plus className="size-4" /> Agregar rol
        </Button>
      </div>

      {errors.length > 0 && (
        <ul className="list-disc space-y-1 rounded-xl border border-destructive/40 bg-destructive/5 p-4 pl-8 text-sm text-destructive">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
      <Button onClick={save}>{initial ? "Guardar cambios" : "Crear jornada en borrador"}</Button>
    </div>
  );
}
