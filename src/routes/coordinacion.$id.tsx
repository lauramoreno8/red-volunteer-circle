import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, CalendarDays, MapPin } from "lucide-react";
import { Empty, Only, PageHeader, Panel, StatusBadge } from "@/components/bits";
import { Board } from "@/components/coord-board";
import { Lifecycle } from "@/components/coord-lifecycle";
import { Attendance, AuditLog, Evaluation, ItemsEditor } from "@/components/coord-panels";
import { JornadaForm } from "@/components/jornada-form";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { pageHead } from "@/lib/brand";
import { fmtDateTime, fmtTime } from "@/lib/format";
import { jorById, requiredTotal, skillName, useDB, useNow } from "@/lib/store";

export const Route = createFileRoute("/coordinacion/$id")({
  head: () => pageHead("Gestión de jornada", "Datos, instrumentos, asignación, asistencia y evaluación de la jornada."),
  component: () => (
    <Only personas={["coordinador"]}>
      <Gestion />
    </Only>
  ),
});

function Gestion() {
  const { id } = Route.useParams();
  const db = useDB();
  const now = useNow(10_000);
  const j = jorById(db, id);
  if (!j)
    return (
      <Empty>
        Jornada no encontrada.{" "}
        <Link to="/coordinacion" className="font-semibold text-primary">
          Volver a coordinación
        </Link>
      </Empty>
    );
  const closed = j.status === "Finalizada" || j.status === "Cancelada";
  return (
    <div>
      <Link to="/coordinacion" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-primary">
        <ArrowLeft className="size-4" /> Coordinación
      </Link>
      <PageHeader title={j.title} subtitle={j.description} actions={<Lifecycle j={j} now={now} />} />
      <div className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        <StatusBadge status={j.status} />
        <span className="flex items-center gap-1.5">
          <CalendarDays className="size-4 text-primary" /> {fmtDateTime(j.start)} – {fmtTime(j.end)}
        </span>
        <span className="flex items-center gap-1.5">
          <MapPin className="size-4 text-primary" /> {j.address} (zona {j.zone})
        </span>
        {j.closeAt && j.status === "Publicada" && !j.algoRun && (
          <span className="text-muted-foreground">Inscripciones hasta {fmtDateTime(j.closeAt)}</span>
        )}
      </div>
      <Tabs defaultValue={j.status === "Borrador" ? "datos" : j.status === "Finalizada" ? "evaluacion" : "asignacion"}>
        <TabsList className="h-auto flex-wrap">
          <TabsTrigger value="datos">Datos y roles</TabsTrigger>
          <TabsTrigger value="instrumentos">Instrumentos</TabsTrigger>
          <TabsTrigger value="asignacion">Asignación</TabsTrigger>
          <TabsTrigger value="asistencia">Asistencia</TabsTrigger>
          <TabsTrigger value="evaluacion">Evaluación</TabsTrigger>
          <TabsTrigger value="bitacora">Historial</TabsTrigger>
        </TabsList>
        <TabsContent value="datos">
          <Panel>
            {j.status === "Borrador" ? (
              <JornadaForm key={j.id} initial={j} onSaved={() => undefined} />
            ) : (
              <div className="space-y-4 text-sm">
                <p className="text-muted-foreground">
                  Los datos ya no se editan después de publicar. Para cambiar la fecha usa «Reprogramar».
                </p>
                <p>Aforo: {j.capacity} personas</p>
                <div className="flex flex-wrap gap-1.5">
                  {j.nocturna && <Badge variant="secondary">Nocturna</Badge>}
                  {j.feriado && <Badge variant="secondary">Feriado</Badge>}
                  {j.riesgo && <Badge variant="secondary">Zona de riesgo</Badge>}
                </div>
                <div>
                  <p className="mb-2 font-semibold">Roles · {requiredTotal(j)} voluntarios en total</p>
                  <ul className="space-y-2">
                    {j.roles.map((r) => (
                      <li key={r.id} className="rounded-xl bg-muted p-3">
                        <b>
                          {r.count} × {r.name}
                        </b>
                        <span className="block text-xs text-muted-foreground">
                          Requiere: {r.skillIds.map((s) => skillName(db, s)).join(", ")}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </Panel>
        </TabsContent>
        <TabsContent value="instrumentos">
          <Panel title="Instrumentos requeridos">
            <ItemsEditor j={j} locked={closed} />
          </Panel>
        </TabsContent>
        <TabsContent value="asignacion">
          <Panel title="Asignación de voluntarios">
            <p className="mb-4 text-sm text-muted-foreground">
              {closed
                ? "La jornada está cerrada; la asignación ya no se puede cambiar."
                : "Arrastra a un voluntario a otro rol o a la lista de espera. Se valida que cumpla las habilidades del rol y cada cambio queda en el historial."}
            </p>
            <Board j={j} locked={closed || j.status === "Borrador"} />
          </Panel>
        </TabsContent>
        <TabsContent value="asistencia">
          <Panel title="Asistencia">
            <Attendance j={j} />
          </Panel>
        </TabsContent>
        <TabsContent value="evaluacion">
          <Panel>
            <Evaluation j={j} />
          </Panel>
        </TabsContent>
        <TabsContent value="bitacora">
          <Panel title="Historial de cambios">
            <AuditLog jornadaId={j.id} />
          </Panel>
        </TabsContent>
      </Tabs>
    </div>
  );
}
