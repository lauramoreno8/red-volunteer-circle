import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, MapPin } from "lucide-react";
import { toast } from "sonner";
import { Empty, PageHeader, Panel, StatusBadge } from "@/components/bits";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { fmtDateTime, fmtTime } from "@/lib/format";
import { meetsRole } from "@/lib/rules";
import { actions, filled, jorById, requiredTotal, skillName, useDB, volById } from "@/lib/store";

export const Route = createFileRoute("/jornadas/$id")({
  head: () => ({
    meta: [
      { title: "Detalle de jornada — SolidariNet" },
      { name: "description", content: "Roles requeridos, instrumentos e inscripción a la jornada." },
      { property: "og:title", content: "Detalle de jornada — SolidariNet" },
      { property: "og:description", content: "Roles requeridos, instrumentos e inscripción a la jornada." },
    ],
  }),
  component: Detalle,
});

function Detalle() {
  const { id } = Route.useParams();
  const db = useDB();
  const j = jorById(db, id);
  const [picked, setPicked] = useState<string[]>([]);
  if (!j)
    return (
      <Empty>
        Jornada no encontrada. <Link to="/jornadas" className="font-semibold text-primary">Ver jornadas</Link>
      </Empty>
    );
  const me = db.session.persona === "voluntario" ? volById(db, db.session.volunteerId) : undefined;
  const mine = me && db.inscripciones.find((i) => i.jornadaId === j.id && i.volunteerId === me.id);
  return (
    <div>
      <PageHeader title={j.title} subtitle={j.description} actions={<StatusBadge status={j.status} />} />
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <Panel title="Roles requeridos" aside={<Badge variant="secondary">{requiredTotal(j)} voluntarios en total</Badge>}>
            <ul className="space-y-3">
              {j.roles.map((r) => {
                const ok = me ? meetsRole(me.skills, r.skillIds) : false;
                return (
                  <li key={r.id} className="flex items-center gap-3 rounded-xl bg-muted p-3">
                    {me && !mine && (
                      <Checkbox
                        aria-label={`Postular a ${r.name}`}
                        disabled={!ok}
                        checked={picked.includes(r.id)}
                        onCheckedChange={(c) => setPicked(c ? [...picked, r.id] : picked.filter((x) => x !== r.id))}
                      />
                    )}
                    <div className="flex-1">
                      <p className="font-semibold">{r.name}</p>
                      <p className="text-xs text-muted-foreground">
                        Requiere: {r.skillIds.map((s) => skillName(db, s)).join(", ")}
                        {me && !ok && " · no cumples este perfil"}
                      </p>
                    </div>
                    <span className="text-sm font-semibold">
                      {filled(db, j.id, r.id)}/{r.count}
                    </span>
                  </li>
                );
              })}
            </ul>
            {me && !mine && j.status === "Publicada" && (
              <Button
                className="mt-4"
                disabled={picked.length === 0}
                onClick={() => {
                  actions.apply(j.id, me.id, picked);
                  toast.success("Inscripción registrada");
                }}
              >
                Inscribirme
              </Button>
            )}
            {mine && (
              <p className="mt-4 flex items-center gap-2 text-sm">
                Tu estado en esta jornada: <StatusBadge status={mine.status} />
              </p>
            )}
          </Panel>
          <Panel title="Instrumentos requeridos">
            {j.items.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aún no se han vinculado instrumentos.</p>
            ) : (
              <ul className="divide-y text-sm">
                {j.items.map((it) => (
                  <li key={it.instrumentId} className="flex justify-between py-2">
                    <span>
                      {it.qty} × {db.instruments.find((x) => x.id === it.instrumentId)?.name}
                    </span>
                    <Badge variant={it.provider === "Voluntario" ? "default" : "outline"}>Lo provee: {it.provider}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
        <Panel className="h-fit space-y-3 text-sm">
          <p className="flex items-center gap-2">
            <CalendarDays className="size-4 text-primary" /> {fmtDateTime(j.start)} – {fmtTime(j.end)}
          </p>
          <p className="flex items-center gap-2">
            <MapPin className="size-4 text-primary" /> {j.address} (zona {j.zone})
          </p>
          <p className="text-muted-foreground">Aforo: {j.capacity} personas</p>
          {j.closeAt && <p className="text-muted-foreground">Inscripciones hasta {fmtDateTime(j.closeAt)}</p>}
          <div className="flex flex-wrap gap-1.5">
            {j.nocturna && <Badge variant="secondary">Nocturna</Badge>}
            {j.feriado && <Badge variant="secondary">Feriado</Badge>}
            {j.riesgo && <Badge variant="secondary">Zona de riesgo</Badge>}
          </div>
        </Panel>
      </div>
    </div>
  );
}
