import { Link } from "@tanstack/react-router";
import { CalendarDays, MapPin } from "lucide-react";
import { fmtDateTime } from "@/lib/format";
import { filled, requiredTotal, useDB, type Jornada } from "@/lib/store";

export function JornadaCard({ j }: { j: Jornada }) {
  const db = useDB();
  const total = requiredTotal(j);
  const got = j.roles.reduce((a, r) => a + filled(db, j.id, r.id), 0);
  return (
    <Link
      to="/jornadas/$id"
      params={{ id: j.id }}
      className="group flex flex-col rounded-2xl border bg-card p-5 shadow-soft transition-transform hover:-translate-y-0.5"
    >
      <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-clay">
        <span>Zona {j.zone}</span>
        <span className="rounded-full bg-secondary px-2 py-0.5 text-secondary-foreground">
          {got}/{total} cupos
        </span>
      </div>
      <h3 className="mt-2 text-xl font-semibold group-hover:text-primary">{j.title}</h3>
      <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{j.description}</p>
      <div className="mt-4 space-y-1 text-sm">
        <p className="flex items-center gap-2">
          <CalendarDays className="size-4 text-primary" /> {fmtDateTime(j.start)}
        </p>
        <p className="flex items-center gap-2 text-muted-foreground">
          <MapPin className="size-4" /> {j.address}
        </p>
      </div>
    </Link>
  );
}

