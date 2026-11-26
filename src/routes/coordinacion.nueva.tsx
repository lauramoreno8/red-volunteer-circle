import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Only, PageHeader, Panel } from "@/components/bits";
import { JornadaForm } from "@/components/jornada-form";
import { pageHead } from "@/lib/brand";

export const Route = createFileRoute("/coordinacion/nueva")({
  head: () => pageHead("Nueva jornada", "Define los datos básicos y los roles requeridos de una nueva jornada."),
  component: Nueva,
});

function Nueva() {
  const navigate = useNavigate();
  return (
    <Only personas={["coordinador"]}>
      <PageHeader title="Nueva jornada" subtitle="Se guarda como borrador hasta que decidas publicarla." />
      <Panel>
        <JornadaForm onSaved={(id) => navigate({ to: "/coordinacion/$id", params: { id } })} />
      </Panel>
    </Only>
  );
}
