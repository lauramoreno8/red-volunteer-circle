import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Users } from "lucide-react";
import { JornadaCard } from "@/components/jornada-card";
import { Button } from "@/components/ui/button";
import { BRAND } from "@/lib/brand";
import { useDB } from "@/lib/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SolidariNet — Voluntariado organizado, impacto real" },
      { name: "description", content: "Regístrate como voluntario, encuentra jornadas afines a tus habilidades y lleva el control de tus horas solidarias." },
      { property: "og:title", content: "SolidariNet — Voluntariado organizado, impacto real" },
      { property: "og:description", content: "Regístrate como voluntario, encuentra jornadas afines a tus habilidades y lleva el control de tus horas solidarias." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const db = useDB();
  const upcoming = db.jornadas
    .filter((j) => j.status === "Publicada" && j.end > Date.now())
    .sort((a, b) => a.start - b.start);
  const hours = db.volunteers.reduce((a, v) => a + v.hours, 0);
  return (
    <div className="space-y-10">
      <section className="bg-hero relative overflow-hidden rounded-3xl p-8 text-primary-foreground md:p-12">
        <div className="absolute -right-16 -top-16 size-64 rounded-full bg-sun/25" />
        <div className="absolute -bottom-24 right-24 size-56 rounded-full border-[18px] border-sun/20" />
        <p className="relative text-sm font-semibold uppercase tracking-widest text-sun">{BRAND}</p>
        <h1 className="relative mt-3 max-w-2xl text-4xl font-semibold leading-tight md:text-6xl">
          Tu tiempo, donde más se necesita.
        </h1>
        <p className="relative mt-4 max-w-xl text-base text-primary-foreground/85">
          Súmate a jornadas afines a tus habilidades, confirma tu participación y lleva la cuenta de cada hora que
          aportas.
        </p>
        <div className="relative mt-7 flex flex-wrap gap-3">
          <Button asChild size="lg" variant="sun">
            <Link to="/registro">
              Quiero ser voluntario <ArrowRight className="size-4" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="onDark">
            <Link to="/jornadas">Ver jornadas</Link>
          </Button>
        </div>
        <dl className="relative mt-10 grid max-w-xl grid-cols-3 gap-4">
          {[
            [db.volunteers.length, "voluntarios"],
            [Math.round(hours), "horas aportadas"],
            [db.jornadas.filter((j) => j.status === "Finalizada").length + 86, "jornadas realizadas"],
          ].map(([n, l]) => (
            <div key={l}>
              <dt className="font-display text-3xl font-semibold text-sun md:text-4xl">{n}</dt>
              <dd className="text-xs text-primary-foreground/80 md:text-sm">{l}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between">
          <h2 className="text-2xl font-semibold md:text-3xl">Próximas jornadas</h2>
          <Link to="/jornadas" className="flex items-center gap-1 text-sm font-semibold text-primary">
            Ver todas <ArrowRight className="size-4" />
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {upcoming.slice(0, 6).map((j) => (
            <JornadaCard key={j.id} j={j} />
          ))}
        </div>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-accent p-6">
        <div className="flex items-center gap-3">
          <Users className="size-8 text-accent-foreground" />
          <p className="max-w-lg text-sm text-accent-foreground">
            Esta es una demostración: usa «Ver como» arriba para recorrer la plataforma como voluntario, coordinador
            o administrador.
          </p>
        </div>
      </section>
    </div>
  );
}
