import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Field, Only, PageHeader, Panel, RankBadge } from "@/components/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pageHead } from "@/lib/brand";
import { ago } from "@/lib/format";
import { DEFAULT_CONFIG, configErrors, type Config } from "@/lib/rules";
import { actions, rankOf, useDB } from "@/lib/store";

export const Route = createFileRoute("/admin/horas")({
  head: () => pageHead("Horas y rangos", "Configura los coeficientes de horas ponderadas y los umbrales de ascenso de rango."),
  component: () => (
    <Only personas={["admin"]}>
      <Horas />
    </Only>
  ),
});

const FIELDS: { key: keyof Config; label: string; hint: string; step: number }[] = [
  { key: "coefNocturna", label: "Coeficiente jornada nocturna", hint: "Cada hora vale × este valor.", step: 0.05 },
  { key: "coefFeriado", label: "Coeficiente feriado", hint: "Cada hora vale × este valor.", step: 0.05 },
  { key: "coefRiesgo", label: "Coeficiente zona de riesgo", hint: "Cada hora vale × este valor.", step: 0.05 },
  { key: "umbralExperto", label: "Horas para ser Experto", hint: "Desde estas horas acumuladas.", step: 1 },
  { key: "umbralLider", label: "Horas para ser Líder", hint: "Desde estas horas acumuladas.", step: 1 },
];

function Horas() {
  const db = useDB();
  const [f, setF] = useState<Record<keyof Config, string>>(() => ({
    coefNocturna: String(db.config.coefNocturna),
    coefFeriado: String(db.config.coefFeriado),
    coefRiesgo: String(db.config.coefRiesgo),
    umbralExperto: String(db.config.umbralExperto),
    umbralLider: String(db.config.umbralLider),
  }));
  const [errors, setErrors] = useState<string[]>([]);
  const fill = (c: Config) =>
    setF({
      coefNocturna: String(c.coefNocturna),
      coefFeriado: String(c.coefFeriado),
      coefRiesgo: String(c.coefRiesgo),
      umbralExperto: String(c.umbralExperto),
      umbralLider: String(c.umbralLider),
    });
  const save = () => {
    const c: Config = {
      coefNocturna: Number(f.coefNocturna),
      coefFeriado: Number(f.coefFeriado),
      coefRiesgo: Number(f.coefRiesgo),
      umbralExperto: Number(f.umbralExperto),
      umbralLider: Number(f.umbralLider),
    };
    const errs = configErrors(c);
    setErrors(errs);
    if (errs.length) return;
    actions.setConfig(c);
    toast.success("Configuración guardada. Los rangos se recalcularon.");
  };
  const vols = [...db.volunteers].sort((a, b) => b.hours - a.hours);
  const log = db.audit.filter((a) => a.kind === "asistencia" || a.kind === "rango").slice(0, 15);
  return (
    <div>
      <PageHeader
        title="Horas y rangos"
        subtitle="Las horas se cuentan del check-in al check-out, se multiplican por el coeficiente de la jornada y suman al acumulado del voluntario."
      />
      <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
        <Panel title="Configuración" className="h-fit">
          <div className="space-y-3">
            {FIELDS.map((x) => (
              <Field key={x.key} label={x.label} hint={x.hint}>
                <Input
                  type="number"
                  step={x.step}
                  min={0}
                  value={f[x.key]}
                  onChange={(e) => setF({ ...f, [x.key]: e.target.value })}
                />
              </Field>
            ))}
          </div>
          {errors.length > 0 && (
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-destructive">
              {errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          )}
          <div className="mt-4 flex gap-2">
            <Button onClick={save}>Guardar</Button>
            <Button variant="outline" onClick={() => fill(DEFAULT_CONFIG)}>
              Valores iniciales
            </Button>
          </div>
        </Panel>
        <div className="space-y-6">
          <Panel title="Voluntarios por horas acumuladas">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="py-2">Voluntario</th>
                    <th>Horas</th>
                    <th>Rango</th>
                    <th>Siguiente ascenso</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {vols.map((v) => {
                    const rank = rankOf(v, db);
                    const next =
                      rank === "Novato" ? db.config.umbralExperto : rank === "Experto" ? db.config.umbralLider : null;
                    return (
                      <tr key={v.id}>
                        <td className="py-2 font-medium">{v.name}</td>
                        <td>{v.hours.toFixed(1)}</td>
                        <td>
                          <RankBadge rank={rank} />
                        </td>
                        <td className="text-muted-foreground">
                          {next === null ? "Rango máximo" : `Faltan ${(next - v.hours).toFixed(1)} h`}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>
          <Panel title="Últimos registros de horas y ascensos">
            {log.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aún no hay registros.</p>
            ) : (
              <ul className="divide-y text-sm">
                {log.map((a) => (
                  <li key={a.id} className="flex justify-between gap-3 py-2">
                    <span>{a.text}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">{ago(a.at)}</span>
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
