import { describe, expect, it } from "vitest";
import {
  DEFAULT_CONFIG,
  HOUR,
  MIN,
  DAY,
  MAX_INTERESTS,
  MAX_SKILLS,
  INSTRUMENT_PERSONAS,
  notificationRecipients,
  canSeeHiddenContact,
  canCancelJornada,
  isRunning,
  canCertify,
  checkinState,
  configErrors,
  confirmDeadline,
  jornadaErrors,
  rankFor,
  runAssignment,
  surveyState,
  weightedHours,
  withinCheckinRadius,
} from "./rules";

describe("reglas de voluntariado", () => {
  it("reserva la vista de instrumentos al coordinador, excluyendo al administrador", () => {
    expect(INSTRUMENT_PERSONAS).toEqual(["coordinador"]);
  });

  it("reserva los avisos del coordinador a su vista y conserva los propios del voluntario", () => {
    expect(notificationRecipients("coordinador", "v1")).toEqual(["coord"]);
    expect(notificationRecipients("admin", "v1")).toEqual([]);
    expect(notificationRecipients("voluntario", "v1")).toEqual(["v1"]);
  });

  it("muestra el correo y el teléfono ocultos solo en la vista de administrador", () => {
    expect(canSeeHiddenContact("admin")).toBe(true);
    expect(canSeeHiddenContact("coordinador")).toBe(false);
    expect(canSeeHiddenContact("voluntario")).toBe(false);
  });

  it("limita a 5 habilidades y 3 áreas de interés", () => {
    expect(MAX_SKILLS).toBe(5);
    expect(MAX_INTERESTS).toBe(3);
  });

  it("permite check-in solo a menos de 200 metros", () => {
    const site = { lat: 4.65, lng: -74.06 };
    expect(withinCheckinRadius({ lat: 4.6513, lng: -74.06 }, site)).toBe(true); // ~145 m
    expect(withinCheckinRadius({ lat: 4.6522, lng: -74.06 }, site)).toBe(false); // ~245 m
  });

  it("abre el check-in de 30 min antes a 60 min después del inicio", () => {
    const start = 1_000 * HOUR;
    expect(checkinState(start, start - 31 * MIN)).toBe("antes");
    expect(checkinState(start, start - 30 * MIN)).toBe("abierto");
    expect(checkinState(start, start + 60 * MIN)).toBe("abierto");
    expect(checkinState(start, start + 61 * MIN)).toBe("cerrado");
  });

  it("no permite cancelar una jornada que ya está en ejecución", () => {
    const start = 10 * HOUR;
    expect(canCancelJornada("Publicada", start, start - MIN)).toBe(true);
    expect(canCancelJornada("Publicada", start, start)).toBe(false);
    expect(canCancelJornada("Publicada", start, start + HOUR)).toBe(false);
    expect(canCancelJornada("Borrador", start, start - MIN)).toBe(false);
  });

  it("da 48 h para confirmar la participación", () => {
    expect(confirmDeadline(0, false)).toBe(48 * HOUR);
  });

  it("solo genera constancia con 10 horas o más", () => {
    expect(canCertify(9.9)).toBe(false);
    expect(canCertify(10)).toBe(true);
  });

  it("asciende de rango al superar los umbrales y pondera las horas", () => {
    expect(rankFor(39, DEFAULT_CONFIG)).toBe("Novato");
    expect(rankFor(40, DEFAULT_CONFIG)).toBe("Experto");
    expect(rankFor(120, DEFAULT_CONFIG)).toBe("Líder");
    const flags = { nocturna: true, feriado: false, riesgo: false };
    expect(weightedHours(0, 4 * HOUR, flags, DEFAULT_CONFIG)).toBe(6);
  });

  it("asigna primero Líder, luego Experto, luego Novato, y por horas dentro del rango", () => {
    const roles = [{ id: "r", skillIds: ["s"], count: 2 }];
    const c = (id: string, rank: "Novato" | "Experto" | "Líder", hours: number) => ({
      id,
      rank,
      hours,
      skills: ["s"],
      roleIds: ["r"],
      available: true,
    });
    const out = runAssignment(roles, [
      c("novato", "Novato", 39),
      c("experto-bajo", "Experto", 50),
      c("lider", "Líder", 121),
      c("experto-alto", "Experto", 90),
    ]);
    expect(out.assigned.map((a) => a.id)).toEqual(["lider", "experto-alto"]);
    expect(out.waitlist).toEqual(["experto-bajo", "novato"]);
  });

  it("asigna el rol que mejor coincide con las habilidades principales", () => {
    const roles = [
      { id: "secundaria", skillIds: ["b"], count: 1 },
      { id: "principal", skillIds: ["a"], count: 1 },
    ];
    const out = runAssignment(roles, [
      { id: "v", rank: "Novato", hours: 1, skills: ["a", "b"], roleIds: ["secundaria", "principal"], available: true },
    ]);
    expect(out.assigned).toEqual([{ id: "v", roleId: "principal" }]);
  });

  it("abre la encuesta 24 h después del cierre y por 7 días", () => {
    expect(surveyState(0, 23 * HOUR)).toBe("pronto");
    expect(surveyState(0, 25 * HOUR)).toBe("abierta");
    expect(surveyState(0, 24 * HOUR + 7 * DAY + MIN)).toBe("cerrada");
  });
  it("exige fecha futura y al menos una habilidad por rol al crear una jornada", () => {
    const base = { title: "Jornada", address: "Calle 1 # 2-3", start: 2 * HOUR, end: 3 * HOUR, capacity: 10 };
    const rol = { name: "Apoyo", skillIds: ["s1"], count: 2 };
    expect(jornadaErrors({ ...base, roles: [rol] }, HOUR)).toEqual([]);
    expect(jornadaErrors({ ...base, roles: [rol] }, 2 * HOUR)).toContain("La fecha y hora de inicio deben ser futuras.");
    expect(jornadaErrors({ ...base, roles: [{ ...rol, skillIds: [] }] }, HOUR)).toContain(
      "El rol «Apoyo» necesita al menos una habilidad.",
    );
    expect(jornadaErrors({ ...base, roles: [] }, HOUR)).toContain("Agrega al menos un rol.");
  });

  it("exige que el umbral de Líder supere al de Experto", () => {
    expect(configErrors(DEFAULT_CONFIG)).toEqual([]);
    expect(configErrors({ ...DEFAULT_CONFIG, umbralLider: DEFAULT_CONFIG.umbralExperto })).toHaveLength(1);
    expect(configErrors({ ...DEFAULT_CONFIG, coefRiesgo: 0.5 })).toHaveLength(1);
  });
});

describe("jornada en ejecución", () => {
  it("solo cuenta entre el inicio y el fin de una jornada publicada", () => {
    const start = 1_000 * HOUR;
    const end = start + 4 * HOUR;
    expect(isRunning("Publicada", start, end, start - MIN)).toBe(false);
    expect(isRunning("Publicada", start, end, start + 35 * MIN)).toBe(true);
    expect(isRunning("Publicada", start, end, end)).toBe(false);
    expect(isRunning("Finalizada", start, end, start + HOUR)).toBe(false);
  });
});
