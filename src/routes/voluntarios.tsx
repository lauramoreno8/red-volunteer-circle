import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, PublicProfile } from "@/components/bits";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { canSeeHiddenContact } from "@/lib/rules";
import { scoreOf, skillName, useDB } from "@/lib/store";

export const Route = createFileRoute("/voluntarios")({
  head: () => ({
    meta: [
      { title: "Comunidad de voluntarios — SolidariNet" },
      { name: "description", content: "Perfiles públicos de los voluntarios: habilidades, horas acumuladas, rango y calificación." },
      { property: "og:title", content: "Comunidad de voluntarios — SolidariNet" },
      { property: "og:description", content: "Perfiles públicos de los voluntarios: habilidades, horas acumuladas, rango y calificación." },
    ],
  }),
  component: Voluntarios,
});

function Voluntarios() {
  const db = useDB();
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const admin = canSeeHiddenContact(db.session.persona);
  const open = admin ? db.volunteers.find((v) => v.id === openId) : undefined;
  const list = db.volunteers
    .filter((v) =>
      `${v.name} ${v.zone} ${v.skills.map((s) => skillName(db, s)).join(" ")}`.toLowerCase().includes(q.toLowerCase()),
    )
    .sort((a, b) => scoreOf(b, db) - scoreOf(a, db));
  return (
    <div>
      <PageHeader
        title="Comunidad"
        subtitle={
          admin
            ? "Perfiles ordenados por rango y horas acumuladas. Haz clic en un perfil para ver su correo y teléfono, aunque estén ocultos."
            : "Perfiles públicos ordenados por rango y horas acumuladas."
        }
        actions={<Input placeholder="Buscar por nombre, zona o habilidad" value={q} onChange={(e) => setQ(e.target.value)} className="w-72 bg-card" />}
      />
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((v) =>
          admin ? (
            <div key={v.id} className="relative rounded-2xl transition-shadow hover:ring-3 hover:ring-ring/40">
              <PublicProfile v={v} />
              <button
                type="button"
                aria-label={`Ver perfil de ${v.name}`}
                onClick={() => setOpenId(v.id)}
                className="absolute inset-0 cursor-pointer rounded-2xl focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
              />
            </div>
          ) : (
            <PublicProfile key={v.id} v={v} />
          ),
        )}
      </div>
      <Dialog open={open !== undefined} onOpenChange={(o) => !o && setOpenId(null)}>
        {open && (
          <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl">
            <DialogHeader>
              <DialogTitle>Perfil de {open.name}</DialogTitle>
              <DialogDescription>
                Vista de administración: incluye el correo y el teléfono aunque el voluntario los haya ocultado al público.
              </DialogDescription>
            </DialogHeader>
            <PublicProfile v={open} reveal />
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
