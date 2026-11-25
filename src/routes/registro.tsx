import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Check, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { AvailabilityEditor, ChipPicker, Field, PageHeader, Panel, useSkillOptions } from "@/components/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MAX_INTERESTS, MAX_SKILLS } from "@/lib/rules";
import { INTERESTS, ZONES, actions, useDB, type Avail } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/registro")({
  head: () => ({
    meta: [
      { title: "Registro de voluntarios — SolidariNet" },
      { name: "description", content: "Crea tu perfil de voluntario: datos, habilidades, intereses y disponibilidad en un solo flujo." },
      { property: "og:title", content: "Registro de voluntarios — SolidariNet" },
      { property: "og:description", content: "Crea tu perfil de voluntario: datos, habilidades, intereses y disponibilidad en un solo flujo." },
    ],
  }),
  component: Registro,
});

const STEPS = ["Tus datos", "Verificación", "Habilidades", "Disponibilidad"];

function Registro() {
  const db = useDB();
  const nav = useNavigate();
  const skillOptions = useSkillOptions();
  const [step, setStep] = useState(0);
  const [f, setF] = useState({ name: "", document: "", email: "", phone: "", address: "", zone: ZONES[0]! });
  const [err, setErr] = useState<Record<string, string>>({});
  const [code, setCode] = useState("");
  const [sent, setSent] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [interests, setInterests] = useState<string[]>([]);
  const [availability, setAvailability] = useState<Avail[]>([]);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF({ ...f, [k]: e.target.value });

  function sendCode() {
    const c = String(Math.floor(100000 + Math.random() * 900000));
    setSent(c);
    setCode("");
    toast.info(`Código enviado a ${f.email}`, { description: `Demo: tu código es ${c}`, duration: 15000 });
  }
  function submitData() {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 3) e["name"] = "Escribe tu nombre completo.";
    if (!/^\d{6,12}$/.test(f.document.trim())) e["document"] = "Solo números, entre 6 y 12 dígitos.";
    else if (db.volunteers.some((v) => v.document === f.document.trim())) e["document"] = "Este documento ya está registrado.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e["email"] = "Correo no válido.";
    else if (db.volunteers.some((v) => v.email.toLowerCase() === f.email.trim().toLowerCase()))
      e["email"] = "Este correo ya está registrado.";
    if (f.phone.trim().length < 7) e["phone"] = "Teléfono no válido.";
    if (!f.address.trim()) e["address"] = "Escribe tu dirección.";
    setErr(e);
    if (Object.keys(e).length) return;
    sendCode();
    setStep(1);
  }
  function finish() {
    actions.registerVolunteer({
      ...f,
      name: f.name.trim(),
      document: f.document.trim(),
      email: f.email.trim().toLowerCase(),
      skills,
      interests,
      availability,
    });
    toast.success("¡Registro completo! Ya puedes inscribirte a jornadas.");
    void nav({ to: "/perfil" });
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Súmate como voluntario" subtitle="Un solo flujo: tus datos, lo que sabes hacer y cuándo puedes." />
      <ol className="mb-6 grid grid-cols-4 gap-2">
        {STEPS.map((s, i) => (
          <li key={s} className={cn("rounded-xl border px-3 py-2 text-xs font-semibold", i === step ? "border-primary bg-primary text-primary-foreground" : i < step ? "bg-secondary text-secondary-foreground" : "bg-card text-muted-foreground")}>
            <span className="flex items-center gap-1.5">
              {i < step ? <Check className="size-3.5" /> : <span>{i + 1}.</span>} {s}
            </span>
          </li>
        ))}
      </ol>
      <Panel>
        {step === 0 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field label="Nombre completo" error={err["name"]}>
                <Input value={f.name} onChange={set("name")} />
              </Field>
            </div>
            <Field label="Documento de identidad" error={err["document"]}>
              <Input value={f.document} onChange={set("document")} inputMode="numeric" />
            </Field>
            <Field label="Correo electrónico" error={err["email"]}>
              <Input type="email" value={f.email} onChange={set("email")} />
            </Field>
            <Field label="Teléfono" error={err["phone"]}>
              <Input value={f.phone} onChange={set("phone")} />
            </Field>
            <Field label="Zona">
              <select className="field" value={f.zone} onChange={set("zone")}>
                {ZONES.map((z) => (
                  <option key={z}>{z}</option>
                ))}
              </select>
            </Field>
            <div className="sm:col-span-2">
              <Field label="Dirección" error={err["address"]}>
                <Input value={f.address} onChange={set("address")} />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Button onClick={submitData}>Continuar</Button>
            </div>
          </div>
        )}
        {step === 1 && (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl bg-accent p-4 text-accent-foreground">
              <MailCheck className="mt-0.5 size-5 shrink-0" />
              <p className="text-sm">
                Enviamos un código de 6 dígitos a <b>{f.email}</b>. En esta demo no se envían correos: el código es{" "}
                <b>{sent}</b>.
              </p>
            </div>
            <Field label="Código de verificación" error={code.length === 6 && code !== sent ? "El código no coincide." : undefined}>
              <Input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" className="max-w-40 text-center text-lg tracking-[0.4em]" />
            </Field>
            <div className="flex gap-2">
              <Button disabled={code !== sent} onClick={() => setStep(2)}>
                Verificar correo
              </Button>
              <Button variant="ghost" onClick={sendCode}>
                Reenviar código
              </Button>
              <Button variant="ghost" onClick={() => setStep(0)}>
                Atrás
              </Button>
            </div>
          </div>
        )}
        {step === 2 && (
          <div className="space-y-6">
            <div>
              <h2 className="mb-1 text-xl font-semibold">Habilidades</h2>
              <p className="mb-3 text-sm text-muted-foreground">Elige hasta {MAX_SKILLS}. Las primeras que marques serán tus habilidades principales.</p>
              <ChipPicker options={skillOptions} value={skills} onChange={setSkills} max={MAX_SKILLS} />
            </div>
            <div>
              <h2 className="mb-3 text-xl font-semibold">Áreas de interés</h2>
              <ChipPicker options={INTERESTS.map((i) => ({ id: i, label: i }))} value={interests} onChange={setInterests} max={MAX_INTERESTS} />
            </div>
            <Button disabled={skills.length === 0} onClick={() => setStep(3)}>
              Continuar
            </Button>
          </div>
        )}
        {step === 3 && (
          <div className="space-y-5">
            <div>
              <h2 className="mb-1 text-xl font-semibold">¿Cuándo puedes ayudar?</h2>
              <p className="mb-3 text-sm text-muted-foreground">Agrega horarios recurrentes (ej. sábados 9–13 h) o fechas puntuales.</p>
              <AvailabilityEditor value={availability} onChange={setAvailability} />
            </div>
            <div className="flex gap-2">
              <Button disabled={availability.length === 0} onClick={finish}>
                Completar registro
              </Button>
              <Button variant="ghost" onClick={() => setStep(2)}>
                Atrás
              </Button>
            </div>
          </div>
        )}
      </Panel>
    </div>
  );
}
