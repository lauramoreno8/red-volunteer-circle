import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, PublicProfile } from "@/components/bits";
import { Input } from "@/components/ui/input";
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
  const list = db.volunteers
    .filter((v) =>
      `${v.name} ${v.zone} ${v.skills.map((s) => skillName(db, s)).join(" ")}`.toLowerCase().includes(q.toLowerCase()),
    )
    .sort((a, b) => scoreOf(b, db) - scoreOf(a, db));
  return (
    <div>
      <PageHeader
        title="Comunidad"
        subtitle="Perfiles públicos ordenados por rango y horas acumuladas."
        actions={<Input placeholder="Buscar por nombre, zona o habilidad" value={q} onChange={(e) => setQ(e.target.value)} className="w-72 bg-card" />}
      />
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((v) => (
          <PublicProfile key={v.id} v={v} />
        ))}
      </div>
    </div>
  );
}
