import { useState } from "react";
import { toast } from "sonner";
import { Field } from "@/components/bits";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toInput } from "@/lib/format";
import { canCancelJornada } from "@/lib/rules";
import { actions, type Jornada } from "@/lib/store";

type Mode = "publicar" | "reprogramar" | "cancelar";

/** Publicar, ejecutar asignación, reprogramar y cancelar (HU-06, HU-07). */
export function Lifecycle({ j, now }: { j: Jornada; now: number }) {
  const [mode, setMode] = useState<Mode | null>(null);
  const [closeAt, setCloseAt] = useState("");
  const [start, setStart] = useState(() => toInput(j.start));
  const [end, setEnd] = useState(() => toInput(j.end));
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const open = (m: Mode) => {
    setError("");
    setStart(toInput(j.start));
    setEnd(toInput(j.end));
    setMode(m);
  };
  const submit = () => {
    if (mode === "publicar") {
      if (j.start <= Date.now()) return setError("La fecha de inicio ya pasó. Edita la jornada antes de publicarla.");
      const c = closeAt ? new Date(closeAt).getTime() : null;
      if (c !== null && (c <= Date.now() || c >= j.start))
        return setError("El cierre de inscripciones debe ser futuro y anterior al inicio de la jornada.");
      const n = actions.publish(j.id, c);
      toast.success(`Jornada publicada. ${n} voluntarios afines fueron notificados.`);
    } else if (mode === "reprogramar") {
      const s = new Date(start).getTime();
      const e = new Date(end).getTime();
      if (!(s > Date.now())) return setError("La nueva fecha de inicio debe ser futura.");
      if (!(e > s)) return setError("La hora de fin debe ser posterior al inicio.");
      actions.reprogram(j.id, s, e);
      toast.success("Jornada reprogramada. Se avisó a confirmados y lista de espera.");
    } else if (mode === "cancelar") {
      actions.cancel(j.id, reason.trim());
      toast.success("Jornada cancelada. Se avisó a todos los inscritos.");
    }
    setMode(null);
  };
  const published = j.status === "Publicada";
  return (
    <>
      {j.status === "Borrador" && <Button onClick={() => open("publicar")}>Publicar</Button>}
      {published && now < j.start && (
        <>
          <Button
            onClick={() => {
              const out = actions.runAlgo(j.id);
              toast.success(`Asignación ejecutada: ${out.assigned.length} asignados, ${out.waitlist.length} en lista de espera.`);
            }}
          >
            Ejecutar asignación
          </Button>
          <Button variant="outline" onClick={() => open("reprogramar")}>
            Reprogramar
          </Button>
        </>
      )}
      {canCancelJornada(j.status, j.start, now) && (
        <Button variant="destructive" onClick={() => open("cancelar")}>
          Cancelar jornada
        </Button>
      )}
      <Dialog open={mode !== null} onOpenChange={(o) => !o && setMode(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {mode === "publicar" ? "Publicar jornada" : mode === "reprogramar" ? "Reprogramar jornada" : "Cancelar jornada"}
            </DialogTitle>
          </DialogHeader>
          {mode === "publicar" && (
            <div className="space-y-3 text-sm">
              <p className="text-muted-foreground">
                Aparecerá en el catálogo público y se avisará a los voluntarios con habilidades y disponibilidad afines.
              </p>
              <Field label="Cierre de inscripciones (opcional)" hint="Al llegar esta fecha se asignan los roles automáticamente.">
                <input type="datetime-local" className="field" value={closeAt} onChange={(e) => setCloseAt(e.target.value)} />
              </Field>
            </div>
          )}
          {mode === "reprogramar" && (
            <div className="space-y-3 text-sm">
              <p className="text-muted-foreground">
                Se avisará a confirmados y lista de espera; los confirmados deberán confirmar de nuevo.
              </p>
              <Field label="Nuevo inicio">
                <input type="datetime-local" className="field" value={start} onChange={(e) => setStart(e.target.value)} />
              </Field>
              <Field label="Nuevo fin">
                <input type="datetime-local" className="field" value={end} onChange={(e) => setEnd(e.target.value)} />
              </Field>
            </div>
          )}
          {mode === "cancelar" && (
            <div className="space-y-3 text-sm">
              <p className="text-muted-foreground">
                Se avisará a todos los inscritos y sus agendas quedarán libres. Esta acción no se puede deshacer.
              </p>
              <Field label="Motivo (opcional)">
                <Textarea value={reason} onChange={(e) => setReason(e.target.value)} />
              </Field>
            </div>
          )}
          {error && <p className="text-sm font-medium text-destructive">{error}</p>}
          <DialogFooter>
            <Button variant="outline" onClick={() => setMode(null)}>
              Volver
            </Button>
            <Button variant={mode === "cancelar" ? "destructive" : "default"} onClick={submit}>
              {mode === "publicar" ? "Publicar" : mode === "reprogramar" ? "Reprogramar" : "Sí, cancelar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
