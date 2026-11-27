import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Only, PageHeader, Panel } from "@/components/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { pageHead } from "@/lib/brand";
import { actions, uid, useDB } from "@/lib/store";

export const Route = createFileRoute("/admin/habilidades")({
  head: () => pageHead("Catálogo de habilidades", "Crea, edita y desactiva las habilidades y categorías que demandan las jornadas."),
  component: () => (
    <Only personas={["admin"]}>
      <Habilidades />
    </Only>
  ),
});

function Habilidades() {
  const db = useDB();
  const [cat, setCat] = useState("");
  const [skill, setSkill] = useState({ name: "", categoryId: "" });
  const usedBy = (id: string) =>
    db.volunteers.filter((v) => v.skills.includes(id)).length +
    db.jornadas.filter((j) => j.roles.some((r) => r.skillIds.includes(id))).length;
  const catId = skill.categoryId || db.categories[0]?.id || "";
  return (
    <div>
      <PageHeader
        title="Catálogo de habilidades"
        subtitle="Las habilidades desactivadas no aparecen en nuevos registros, pero conservan su historial."
      />
      <div className="grid gap-6 lg:grid-cols-[20rem_1fr]">
        <Panel title="Categorías" className="h-fit">
          <ul className="space-y-2">
            {db.categories.map((c) => (
              <li key={c.id} className="flex items-center gap-2">
                <Input
                  aria-label="Nombre de la categoría"
                  defaultValue={c.name}
                  onBlur={(e) => {
                    const name = e.target.value.trim();
                    if (name && name !== c.name) actions.saveCategory({ ...c, name });
                    else e.target.value = c.name;
                  }}
                />
                <Switch
                  aria-label={`Activa: ${c.name}`}
                  checked={c.active}
                  onCheckedChange={(v) => actions.saveCategory({ ...c, active: v })}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Eliminar categoría"
                  onClick={() =>
                    actions.deleteCategory(c.id)
                      ? toast.success("Categoría eliminada")
                      : toast.error("Tiene habilidades asociadas. Muévelas a otra categoría o desactívala.")
                  }
                >
                  <Trash2 className="size-4" />
                </Button>
              </li>
            ))}
          </ul>
          <form
            className="mt-4 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!cat.trim()) return;
              actions.saveCategory({ id: uid(), name: cat.trim(), active: true });
              setCat("");
            }}
          >
            <Input placeholder="Nueva categoría" value={cat} onChange={(e) => setCat(e.target.value)} />
            <Button type="submit" variant="secondary" size="icon" aria-label="Agregar categoría">
              <Plus className="size-4" />
            </Button>
          </form>
        </Panel>

        <Panel title="Habilidades">
          <form
            className="mb-4 flex flex-wrap gap-2 rounded-xl bg-muted p-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!skill.name.trim() || !catId) return;
              actions.saveSkill({ id: uid(), name: skill.name.trim(), categoryId: catId, active: true });
              setSkill({ name: "", categoryId: skill.categoryId });
              toast.success("Habilidad creada");
            }}
          >
            <Input
              className="w-56 bg-card"
              placeholder="Nueva habilidad"
              value={skill.name}
              onChange={(e) => setSkill({ ...skill, name: e.target.value })}
            />
            <select className="field w-44" value={catId} onChange={(e) => setSkill({ ...skill, categoryId: e.target.value })}>
              {db.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <Button type="submit" variant="secondary">
              <Plus className="size-4" /> Agregar
            </Button>
          </form>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="py-2">Habilidad</th>
                  <th>Categoría</th>
                  <th>En uso</th>
                  <th>Activa</th>
                  <th />
                </tr>
              </thead>
              <tbody className="divide-y">
                {db.skills.map((k) => (
                  <tr key={k.id} className={k.active ? "" : "opacity-60"}>
                    <td className="py-2 pr-2">
                      <Input
                        aria-label="Nombre de la habilidad"
                        defaultValue={k.name}
                        onBlur={(e) => {
                          const name = e.target.value.trim();
                          if (name && name !== k.name) actions.saveSkill({ ...k, name });
                          else e.target.value = k.name;
                        }}
                      />
                    </td>
                    <td className="pr-2">
                      <select
                        aria-label="Categoría"
                        className="field w-40"
                        value={k.categoryId}
                        onChange={(e) => actions.saveSkill({ ...k, categoryId: e.target.value })}
                      >
                        {db.categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="text-muted-foreground">{usedBy(k.id)}</td>
                    <td>
                      <Switch
                        aria-label={`Activa: ${k.name}`}
                        checked={k.active}
                        onCheckedChange={(v) => actions.saveSkill({ ...k, active: v })}
                      />
                    </td>
                    <td className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Eliminar habilidad"
                        onClick={() =>
                          actions.deleteSkill(k.id)
                            ? toast.success("Habilidad eliminada")
                            : toast("Ya se usó en perfiles o jornadas: se desactivó para conservar el historial.")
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
      </div>
    </div>
  );
}
