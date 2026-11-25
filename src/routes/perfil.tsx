import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarCheck, Download, Lock } from "lucide-react";
import { toast } from "sonner";
import { AvailabilityEditor, ChipPicker, Field, Only, PageHeader, Panel, PublicProfile, useSkillOptions } from "@/components/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { downloadCertificate } from "@/lib/exports";
import { fmtDateTime } from "@/lib/format";
import { CERT_MIN_HOURS, MAX_INTERESTS, MAX_SKILLS, canCertify } from "@/lib/rules";
import { INTERESTS, actions, jorById, rankOf, useDB, volById } from "@/lib/store";

export const Route = createFileRoute("/perfil")({
  head: () => ({
    meta: [
      { title: "Mi perfil — SolidariNet" },
      { name: "description", content: "Tu perfil público de voluntario: habilidades, horas, rango, calificación y constancia de horas." },
      { property: "og:title", content: "Mi perfil — SolidariNet" },
      { property: "og:description", content: "Tu perfil público de voluntario: habilidades, horas, rango, calificación y constancia de horas." },
    ],
  }),
  component: () => (
    <Only personas={["voluntario"]}>
      <Perfil />
    </Only>
  ),
});

function Perfil() {
  const db = useDB();
  const v = volById(db, db.session.volunteerId);
  const skillOptions = useSkillOptions(v?.skills ?? []);
  if (!v)
    return (
      <Button asChild>
        <Link to="/registro">Registrarme</Link>
      </Button>
    );
  const up = (patch: Parameters<typeof actions.updateVolunteer>[1]) => actions.updateVolunteer(v.id, patch);
  const mine = db.inscripciones.filter((i) => i.volunteerId === v.id);
  const agenda = mine
    .filter((i) => i.status === "Confirmado")
    .flatMap((i) => {
      const j = jorById(db, i.jornadaId);
      return j && j.status === "Publicada" ? [j] : [];
    });
  const done = mine.filter((i) => i.status === "Completado");
  const roles = [
    ...new Set([
      ...v.pastRoles,
      ...done.flatMap((i) => jorById(db, i.jornadaId)?.roles.find((r) => r.id === i.roleId)?.name ?? []),
    ]),
  ];
  const ok = canCertify(v.hours);

  return (
    <div>
      <PageHeader title="Mi perfil" subtitle={`Registrado el ${new Date(v.createdAt).toLocaleString("es")}. Los cambios aplican de inmediato a futuras asignaciones.`} />
      <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
        <div className="space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Así te ven los demás</p>
          <PublicProfile v={v} />
          <Panel title="Constancia de horas">
            <p className="text-sm text-muted-foreground">
              PDF con tu nombre, documento, {v.hours.toFixed(1)} horas, rango {rankOf(v, db)} y {v.pastJornadas + done.length} jornadas, con sello y firma digital.
            </p>
            <Button
              className="mt-4 w-full"
              disabled={!ok}
              onClick={() =>
                void downloadCertificate({
                  name: v.name,
                  document: v.document,
                  hours: v.hours,
                  rank: rankOf(v, db),
                  jornadas: v.pastJornadas + done.length,
                  roles,
                }).then(() => toast.success("Constancia descargada"))
              }
            >
              <Download className="size-4" /> Descargar constancia PDF
            </Button>
            {!ok && (
              <p className="mt-2 flex items-center gap-1.5 text-xs text-clay">
                <Lock className="size-3.5" /> Disponible desde {CERT_MIN_HOURS} horas. Te faltan {(CERT_MIN_HOURS - v.hours).toFixed(1)} h.
              </p>
            )}
          </Panel>
        </div>
        <div className="space-y-6">
          <Panel title="Datos de contacto">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nombre" hint="Dato crítico: no editable">
                <Input value={v.name} disabled />
              </Field>
              <Field label="Documento" hint="Dato crítico: no editable">
                <Input value={v.document} disabled />
              </Field>
              <Field label="Correo" hint="Dato crítico: no editable">
                <Input value={v.email} disabled />
              </Field>
              <Field label="Teléfono">
                <Input value={v.phone} onChange={(e) => up({ phone: e.target.value })} />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Dirección">
                  <Input value={v.address} onChange={(e) => up({ address: e.target.value })} />
                </Field>
              </div>
              <label className="flex items-center gap-3 text-sm">
                <Switch checked={v.hideEmail} onCheckedChange={(c) => up({ hideEmail: c })} /> Ocultar mi correo
              </label>
              <label className="flex items-center gap-3 text-sm">
                <Switch checked={v.hidePhone} onCheckedChange={(c) => up({ hidePhone: c })} /> Ocultar mi teléfono
              </label>
            </div>
          </Panel>
          <Panel title="Habilidades e intereses">
            <ChipPicker options={skillOptions} value={v.skills} onChange={(skills) => up({ skills })} max={MAX_SKILLS} />
            <div className="mt-5">
              <ChipPicker options={INTERESTS.map((i) => ({ id: i, label: i }))} value={v.interests} onChange={(interests) => up({ interests })} max={MAX_INTERESTS} />
            </div>
          </Panel>
          <Panel title="Disponibilidad">
            <AvailabilityEditor value={v.availability} onChange={(availability) => up({ availability })} />
            <h3 className="mb-2 mt-6 flex items-center gap-2 text-base font-semibold">
              <CalendarCheck className="size-4 text-primary" /> Agenda comprometida
            </h3>
            {agenda.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin jornadas confirmadas. Al confirmar una, ese horario se bloquea aquí automáticamente.</p>
            ) : (
              <ul className="space-y-1.5 text-sm">
                {agenda.map((j) => (
                  <li key={j.id} className="flex justify-between rounded-lg bg-muted px-3 py-2">
                    <span className="font-medium">{j.title}</span>
                    <span className="text-muted-foreground">{fmtDateTime(j.start)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
