import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Empty, PageHeader } from "@/components/bits";
import { JornadaCard } from "@/components/jornada-card";
import { ZONES, useDB } from "@/lib/store";

export const Route = createFileRoute("/jornadas/")({
  head: () => ({
    meta: [
      { title: "Jornadas abiertas — SolidariNet" },
      { name: "description", content: "Catálogo público de jornadas solidarias con inscripciones abiertas." },
      { property: "og:title", content: "Jornadas abiertas — SolidariNet" },
      { property: "og:description", content: "Catálogo público de jornadas solidarias con inscripciones abiertas." },
    ],
  }),
  component: Jornadas,
});

function Jornadas() {
  const db = useDB();
  const [zone, setZone] = useState("");
  const list = db.jornadas
    .filter((j) => j.status === "Publicada" && j.end > Date.now() && (!zone || j.zone === zone))
    .sort((a, b) => a.start - b.start);
  return (
    <div>
      <PageHeader
        title="Jornadas"
        subtitle="Actividades publicadas con inscripciones abiertas."
        actions={
          <select aria-label="Zona" className="field w-44" value={zone} onChange={(e) => setZone(e.target.value)}>
            <option value="">Todas las zonas</option>
            {ZONES.map((z) => (
              <option key={z}>{z}</option>
            ))}
          </select>
        }
      />
      {list.length === 0 ? (
        <Empty>No hay jornadas publicadas en esta zona.</Empty>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((j) => (
            <JornadaCard key={j.id} j={j} />
          ))}
        </div>
      )}
    </div>
  );
}
