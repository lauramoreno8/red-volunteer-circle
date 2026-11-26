import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { Only, PageHeader, StatusBadge } from "@/components/bits";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/brand";
import { fmtDateTime } from "@/lib/format";
import { filled, requiredTotal, useDB } from "@/lib/store";

export const Route = createFileRoute("/coordinacion/")({
  head: () => pageHead("Coordinación de jornadas", "Crea, publica y gestiona jornadas, asignaciones, asistencia y evaluaciones."),
  component: () => (
    <Only personas={["coordinador"]}>
      <Coordinacion />
    </Only>
  ),
});

function Coordinacion() {
  const db = useDB();
  const list = [...db.jornadas].sort((a, b) => b.start - a.start);
  return (
    <div>
      <PageHeader
        title="Coordinación"
        subtitle="Todas las jornadas: borradores, publicadas, finalizadas y canceladas."
        actions={
          <Button asChild>
            <Link to="/coordinacion/nueva">
              <Plus className="size-4" /> Nueva jornada
            </Link>
          </Button>
        }
      />
      <div className="space-y-3">
        {list.map((j) => {
          const ins = db.inscripciones.filter((i) => i.jornadaId === j.id);
          const alerts = ins.filter((i) => i.status === "Confirmado" && !i.checkIn && i.alerted).length;
          const toRate = j.status === "Finalizada" ? ins.filter((i) => i.status === "Completado" && i.rating === null).length : 0;
          const got = j.roles.reduce((a, r) => a + filled(db, j.id, r.id), 0);
          return (
            <Link
              key={j.id}
              to="/coordinacion/$id"
              params={{ id: j.id }}
              className="flex flex-wrap items-center gap-4 rounded-2xl border bg-card p-4 shadow-soft transition-transform hover:-translate-y-0.5"
            >
              <div className="min-w-56 flex-1">
                <p className="text-lg font-semibold">{j.title}</p>
                <p className="text-sm text-muted-foreground">
                  {fmtDateTime(j.start)} · Zona {j.zone}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                {alerts > 0 && (
                  <span className="rounded-full bg-clay px-2 py-0.5 text-clay-foreground">{alerts} sin check-in</span>
                )}
                {toRate > 0 && (
                  <span className="rounded-full bg-sun px-2 py-0.5 text-sun-foreground">{toRate} por calificar</span>
                )}
                <span className="rounded-full bg-secondary px-2 py-0.5 text-secondary-foreground">
                  {got}/{requiredTotal(j)} cupos
                </span>
                <StatusBadge status={j.status} />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
