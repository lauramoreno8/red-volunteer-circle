import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, LogIn, LogOut, MapPin, Timer } from "lucide-react";
import { toast } from "sonner";
import { Empty, Only, PageHeader, Panel, Stars, StatusBadge } from "@/components/bits";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { pageHead } from "@/lib/brand";
import { fmtDateTime, fmtTime, until } from "@/lib/format";
import { checkinState, coefFor, confirmDeadline, surveyState, type Point } from "@/lib/rules";
import { actions, useDB, useNow, type DB, type Inscripcion, type Jornada } from "@/lib/store";

export const Route = createFileRoute("/mis-jornadas")({
  head: () =>
    pageHead("Mis jornadas", "Confirma tu participación, registra tu llegada y salida, y responde la encuesta de cada jornada."),
  component: () => (
    <Only personas={["voluntario"]}>
      <MisJornadas />
    </Only>
  ),
});

type Row = { i: Inscripcion; j: Jornada };
const roleName = ({ i, j }: Row) => j.roles.find((r) => r.id === i.roleId)?.name ?? "Sin rol asignado";

function MisJornadas() {
  const db = useDB();
  const now = useNow(10_000);
  const meId = db.session.volunteerId;
  const rows: Row[] = db.inscripciones
    .filter((i) => i.volunteerId === meId)
    .flatMap((i) => {
      const j = db.jornadas.find((x) => x.id === i.jornadaId);
      return j ? [{ i, j }] : [];
    })
    .sort((a, b) => a.j.start - b.j.start);
  const live = (r: Row) => r.j.status === "Publicada";
  const pend = rows.filter((r) => live(r) && r.i.status === "Pendiente");
  const conf = rows.filter((r) => live(r) && r.i.status === "Confirmado");
  const wait = rows.filter((r) => live(r) && (r.i.status === "Inscrito" || r.i.status === "En espera"));
  const past = rows.filter((r) => !pend.includes(r) && !conf.includes(r) && !wait.includes(r)).reverse();
  return (
    <div className="space-y-8">
      <PageHeader
        title="Mis jornadas"
        subtitle="Confirma tu participación, registra tu llegada y salida, y cuéntanos cómo te fue."
        actions={
          <Button asChild variant="outline">
            <Link to="/jornadas">Buscar jornadas</Link>
          </Button>
        }
      />
      {rows.length === 0 && <Empty>Aún no te has inscrito a ninguna jornada.</Empty>}
      {pend.length > 0 && (
        <Section title="Por confirmar">
          {pend.map((r) => (
            <ConfirmCard key={r.i.id} r={r} db={db} now={now} />
          ))}
        </Section>
      )}
      {conf.length > 0 && (
        <Section title="Confirmadas">
          {conf.map((r) => (
            <AttendCard key={r.i.id} r={r} db={db} now={now} />
          ))}
        </Section>
      )}
      {wait.length > 0 && (
        <Section title="Inscripciones y lista de espera">
          {wait.map((r) => (
            <Panel key={r.i.id}>
              <Head r={r} />
              <p className="mt-3 text-sm text-muted-foreground">
                {r.i.status === "Inscrito"
                  ? "Tu inscripción está registrada. Te avisaremos cuando se asignen los roles."
                  : "Estás en lista de espera. Si se libera un cupo afín a tus habilidades te avisaremos."}
              </p>
              {r.i.possibleReplacement && (
                <p className="mt-2 text-sm font-semibold text-clay">
                  Preaviso: podrías ser llamado como reemplazo en esta jornada. Mantente atento.
                </p>
              )}
              <Button
                className="mt-3"
                size="sm"
                variant="outline"
                onClick={() => {
                  actions.withdraw(r.i.id);
                  toast.success("Inscripción retirada");
                }}
              >
                Retirar inscripción
              </Button>
            </Panel>
          ))}
        </Section>
      )}
      {past.length > 0 && (
        <Section title="Historial">
          {past.map((r) => (
            <PastCard key={r.i.id} r={r} db={db} now={now} />
          ))}
        </Section>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-2xl font-semibold">{title}</h2>
      <div className="grid gap-4 lg:grid-cols-2">{children}</div>
    </section>
  );
}

function Head({ r }: { r: Row }) {
  const { i, j } = r;
  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <Link to="/jornadas/$id" params={{ id: j.id }} className="text-xl font-semibold hover:text-primary">
          {j.title}
        </Link>
        <StatusBadge status={j.status === "Cancelada" ? "Cancelada" : i.status} />
      </div>
      <p className="mt-1 text-sm font-medium text-clay">{roleName(r)}</p>
      <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
        <CalendarDays className="size-4" /> {fmtDateTime(j.start)} – {fmtTime(j.end)}
      </p>
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <MapPin className="size-4" /> {j.address}
      </p>
    </div>
  );
}

const instrName = (db: DB, id: string) => db.instruments.find((x) => x.id === id)?.name ?? "Instrumento";
const committedByOthers = (db: DB, r: Row, instrumentId: string) =>
  db.inscripciones.filter(
    (x) =>
      x.jornadaId === r.j.id &&
      x.id !== r.i.id &&
      (x.status === "Confirmado" || x.status === "Completado") &&
      x.commitments.includes(instrumentId),
  ).length;

function ConfirmCard({ r, db, now }: { r: Row; db: DB; now: number }) {
  const { i, j } = r;
  const [picked, setPicked] = useState<string[]>([]);
  const deadline = i.notifiedAt ? confirmDeadline(i.notifiedAt, i.urgent) : null;
  return (
    <Panel>
      <Head r={r} />
      {deadline && (
        <p className={`mt-3 flex items-center gap-2 text-sm font-semibold ${i.urgent ? "text-clay" : ""}`}>
          <Timer className="size-4" />
          {i.urgent ? "Reemplazo urgente: " : ""}Te quedan {until(deadline, now)} para responder. Si no respondes, se libera tu cupo.
        </p>
      )}
      <div className="mt-4 rounded-xl bg-muted p-3">
        <p className="text-sm font-semibold">Instrumentos requeridos</p>
        {j.items.length === 0 && <p className="mt-1 text-sm text-muted-foreground">Esta jornada no requiere instrumentos.</p>}
        <ul className="mt-2 space-y-2 text-sm">
          {j.items.map((it) => {
            const others = committedByOthers(db, r, it.instrumentId);
            return (
              <li key={it.instrumentId} className="flex items-center gap-2">
                {it.provider === "Voluntario" ? (
                  <Checkbox
                    id={`${i.id}-${it.instrumentId}`}
                    checked={picked.includes(it.instrumentId)}
                    onCheckedChange={(c) =>
                      setPicked(c ? [...picked, it.instrumentId] : picked.filter((x) => x !== it.instrumentId))
                    }
                  />
                ) : (
                  <span className="inline-block size-4" />
                )}
                <label htmlFor={`${i.id}-${it.instrumentId}`} className="flex-1">
                  {it.qty} × {instrName(db, it.instrumentId)}
                </label>
                <span className="text-xs text-muted-foreground">
                  {it.provider === "Voluntario" ? `Lo llevan voluntarios · ${others} ya comprometido(s)` : "Estará en el lugar"}
                </span>
              </li>
            );
          })}
        </ul>
        {j.items.some((it) => it.provider === "Voluntario") && (
          <p className="mt-2 text-xs text-muted-foreground">Marca lo que te comprometes a llevar.</p>
        )}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          onClick={() => {
            actions.respond(i.id, true, picked);
            toast.success("Participación confirmada");
          }}
        >
          Confirmar participación
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            actions.respond(i.id, false);
            toast("Rechazaste la asignación; el cupo se ofrecerá a la lista de espera.");
          }}
        >
          Rechazar
        </Button>
      </div>
    </Panel>
  );
}

function AttendCard({ r, db, now }: { r: Row; db: DB; now: number }) {
  const { i, j } = r;
  const state = checkinState(j.start, now);
  const coef = coefFor(j, db.config);
  const tryCheckIn = (pos: Point | null, err = "") => {
    const out = actions.checkIn(i.id, pos, err);
    if (out.ok) toast.success(out.msg);
    else toast.error(`No se pudo registrar tu llegada: ${out.msg}`);
  };
  const realGps = () => {
    if (!("geolocation" in navigator)) return tryCheckIn(null);
    navigator.geolocation.getCurrentPosition(
      (p) => tryCheckIn({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => tryCheckIn(null),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  };
  return (
    <Panel>
      <Head r={r} />
      {i.commitments.length > 0 && (
        <p className="mt-3 text-sm">
          Te comprometiste a llevar: <b>{i.commitments.map((c) => instrName(db, c)).join(", ")}</b>
        </p>
      )}
      {coef > 1 && (
        <Badge variant="secondary" className="mt-3">
          Horas ponderadas ×{coef.toFixed(2)}
        </Badge>
      )}
      <div className="mt-4 rounded-xl bg-muted p-3 text-sm">
        {i.checkIn ? (
          <>
            <p className="font-semibold">Llegada registrada a las {fmtTime(i.checkIn.at)}</p>
            <p className="text-xs text-muted-foreground">
              Coordenadas: {i.checkIn.lat.toFixed(5)}, {i.checkIn.lng.toFixed(5)}
            </p>
            <Button
              className="mt-3"
              onClick={() => {
                actions.checkOut(i.id);
                toast.success("Salida registrada; tus horas ya se sumaron.");
              }}
            >
              <LogOut className="size-4" /> Registrar salida
            </Button>
            <p className="mt-2 text-xs text-muted-foreground">
              Si no registras la salida, se cierra sola a las {fmtTime(j.end)}.
            </p>
          </>
        ) : state === "antes" ? (
          <p>
            El check-in se habilita 30 minutos antes del inicio (en {until(j.start - 30 * 60_000, now)}).
          </p>
        ) : state === "cerrado" ? (
          <p className="font-semibold text-destructive">
            La ventana de check-in cerró 60 minutos después del inicio.
          </p>
        ) : (
          <>
            <p className="font-semibold">Check-in abierto</p>
            <p className="text-xs text-muted-foreground">
              Debes estar a menos de 200 metros del lugar. Cierra a las {fmtTime(j.start + 60 * 60_000)}.
            </p>
            <Button className="mt-3" onClick={realGps}>
              <LogIn className="size-4" /> Hacer check-in
            </Button>
            <div className="mt-3 border-t pt-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Simular ubicación (solo para la demo)
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => tryCheckIn({ lat: j.lat + 0.0003, lng: j.lng })}>
                  Estoy en el lugar
                </Button>
                <Button size="sm" variant="outline" onClick={() => tryCheckIn({ lat: j.lat + 0.01, lng: j.lng })}>
                  Estoy a 1 km
                </Button>
                <Button size="sm" variant="outline" onClick={() => tryCheckIn(null)}>
                  GPS apagado
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </Panel>
  );
}

function PastCard({ r, db, now }: { r: Row; db: DB; now: number }) {
  const { i, j } = r;
  const done = i.status === "Completado";
  const survey = db.surveys.find((s) => s.jornadaId === j.id && s.volunteerId === i.volunteerId);
  const sState = surveyState(j.end, now);
  const [f, setF] = useState({ organizacion: 0, comunicacion: 0, logistica: 0, comment: "" });
  const ready = f.organizacion > 0 && f.comunicacion > 0 && f.logistica > 0;
  return (
    <Panel>
      <Head r={r} />
      {done && (
        <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-xl bg-muted p-3">
            <p className="text-xs text-muted-foreground">Horas sumadas</p>
            <p className="font-display text-2xl font-semibold">{i.hours.toFixed(1)}</p>
          </div>
          <div className="rounded-xl bg-muted p-3">
            <p className="text-xs text-muted-foreground">Calificación del coordinador</p>
            {i.rating ? <Stars value={i.rating} /> : <p className="text-muted-foreground">Pendiente</p>}
          </div>
        </div>
      )}
      {j.status === "Cancelada" && <p className="mt-3 text-sm text-muted-foreground">La jornada fue cancelada.</p>}
      {done && survey && <p className="mt-3 text-sm text-muted-foreground">Gracias, ya respondiste la encuesta.</p>}
      {done && !survey && sState === "pronto" && (
        <p className="mt-3 text-sm text-muted-foreground">
          La encuesta de satisfacción se habilita 24 h después del cierre.
        </p>
      )}
      {done && !survey && sState === "cerrada" && (
        <p className="mt-3 text-sm text-muted-foreground">El plazo de 7 días para la encuesta ya terminó.</p>
      )}
      {done && !survey && sState === "abierta" && (
        <div className="mt-4 space-y-3 rounded-xl bg-muted p-3 text-sm">
          <p className="font-semibold">Encuesta de satisfacción</p>
          {(
            [
              ["organizacion", "Organización"],
              ["comunicacion", "Comunicación"],
              ["logistica", "Logística"],
            ] as const
          ).map(([k, label]) => (
            <div key={k} className="flex items-center justify-between">
              <span>{label}</span>
              <Stars value={f[k]} onChange={(n) => setF({ ...f, [k]: n })} size={20} />
            </div>
          ))}
          <Textarea
            placeholder="Comentario (opcional)"
            value={f.comment}
            onChange={(e) => setF({ ...f, comment: e.target.value })}
            className="bg-card"
          />
          <Button
            disabled={!ready}
            onClick={() => {
              actions.submitSurvey({ jornadaId: j.id, volunteerId: i.volunteerId, ...f });
              toast.success("¡Gracias por tu opinión!");
            }}
          >
            Enviar encuesta
          </Button>
        </div>
      )}
    </Panel>
  );
}
