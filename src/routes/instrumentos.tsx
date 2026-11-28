import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Field, Only, PageHeader, Panel } from "@/components/bits";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { pageHead } from "@/lib/brand";
import { INSTRUMENT_PERSONAS } from "@/lib/rules";
import { INSTR_CATEGORIES, actions, uid, useDB, type InstrStatus, type Instrument } from "@/lib/store";

export const Route = createFileRoute("/instrumentos")({
  head: () => pageHead("Instrumentos y materiales", "Catálogo de instrumentos y materiales disponibles para las jornadas."),
  component: () => (
    <Only personas={INSTRUMENT_PERSONAS}>
      <Instrumentos />
    </Only>
  ),
});

const STATUSES: InstrStatus[] = ["Operativo", "En mantenimiento", "Fuera de servicio"];
const blank = (): Instrument => ({
  id: "",
  name: "",
  category: INSTR_CATEGORIES[0]!,
  description: "",
  status: "Operativo",
  active: true,
});

function Instrumentos() {
  const db = useDB();
  const [edit, setEdit] = useState<Instrument | null>(null);
  const uses = (id: string) => db.jornadas.filter((j) => j.items.some((it) => it.instrumentId === id)).length;
  const save = () => {
    if (!edit) return;
    if (edit.name.trim().length < 2) {
      toast.error("Escribe el nombre del instrumento.");
      return;
    }
    actions.saveInstrument({ ...edit, id: edit.id || uid(), name: edit.name.trim() });
    toast.success("Instrumento guardado");
    setEdit(null);
  };
  return (
    <div>
      <PageHeader
        title="Instrumentos y materiales"
        subtitle="Catálogo que luego se vincula a cada jornada con su cantidad y responsable."
        actions={
          <Button onClick={() => setEdit(blank())}>
            <Plus className="size-4" /> Nuevo instrumento
          </Button>
        }
      />
      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="py-2">Nombre</th>
                <th>Categoría</th>
                <th>Estado</th>
                <th>Jornadas</th>
                <th>Activo</th>
                <th />
              </tr>
            </thead>
            <tbody className="divide-y">
              {db.instruments.map((x) => (
                <tr key={x.id} className={x.active ? "" : "opacity-60"}>
                  <td className="py-2.5 font-medium">
                    {x.name}
                    <span className="block text-xs font-normal text-muted-foreground">{x.description}</span>
                  </td>
                  <td>{x.category}</td>
                  <td>
                    <Badge variant={x.status === "Operativo" ? "secondary" : x.status === "En mantenimiento" ? "outline" : "destructive"}>
                      {x.status}
                    </Badge>
                  </td>
                  <td>{uses(x.id)}</td>
                  <td>
                    <Switch
                      aria-label={`Activo: ${x.name}`}
                      checked={x.active}
                      onCheckedChange={(c) => actions.saveInstrument({ ...x, active: c })}
                    />
                  </td>
                  <td className="whitespace-nowrap text-right">
                    <Button variant="ghost" size="icon" aria-label="Editar" onClick={() => setEdit(x)}>
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Eliminar"
                      onClick={() =>
                        actions.deleteInstrument(x.id)
                          ? toast.success("Instrumento eliminado")
                          : toast("Tiene jornadas asociadas: se desactivó para conservar el historial.")
                      }
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <Dialog open={edit !== null} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{edit?.id ? "Editar instrumento" : "Nuevo instrumento"}</DialogTitle>
          </DialogHeader>
          {edit && (
            <div className="space-y-3">
              <Field label="Nombre">
                <Input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
              </Field>
              <Field label="Categoría">
                <select className="field" value={edit.category} onChange={(e) => setEdit({ ...edit, category: e.target.value })}>
                  {INSTR_CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Field>
              <Field label="Descripción">
                <Textarea value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} />
              </Field>
              <Field label="Estado operativo">
                <select className="field" value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value as InstrStatus })}>
                  {STATUSES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Field>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEdit(null)}>
              Cancelar
            </Button>
            <Button onClick={save}>Guardar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
