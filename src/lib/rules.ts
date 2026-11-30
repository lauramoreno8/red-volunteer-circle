// Reglas de negocio puras (sin estado), cubiertas por rules.test.ts.
export const MAX_SKILLS = 5;
export const MAX_INTERESTS = 3;
export const CHECKIN_RADIUS_M = 200;
export const CHECKIN_BEFORE_MIN = 30;
export const CHECKIN_AFTER_MIN = 60;
export const CONFIRM_HOURS = 48;
export const URGENT_CONFIRM_MIN = 15;
export const CERT_MIN_HOURS = 10;
export const PREAVISO_MIN = 15;
export const ALERTA_MIN = 30;
export const SURVEY_DELAY_H = 24;
export const SURVEY_DAYS = 7;

export const MIN = 60_000;
export const HOUR = 3_600_000;
export const DAY = 86_400_000;

export type Rank = "Novato" | "Experto" | "Líder";

// Visibilidad de la demo; no sustituye permisos de un backend real.
export const INSTRUMENT_PERSONAS = ["coordinador"] satisfies ("voluntario" | "coordinador" | "admin")[];

/** Solo la administración ve el correo y el teléfono que un voluntario ocultó de su perfil público. */
export function canSeeHiddenContact(persona: "voluntario" | "coordinador" | "admin"): boolean {
  return persona === "admin";
}

/** Una jornada publicada solo se puede cancelar antes de que empiece; en ejecución ya no. */
export function canCancelJornada(status: string, startMs: number, nowMs: number): boolean {
  return status === "Publicada" && nowMs < startMs;
}

/** Una jornada está en ejecución cuando está publicada, ya empezó y aún no llega su hora de fin. */
export function isRunning(status: string, startMs: number, endMs: number, nowMs: number): boolean {
  return status === "Publicada" && nowMs >= startMs && nowMs < endMs;
}

export function notificationRecipients(persona: "voluntario" | "coordinador" | "admin", volunteerId: string): string[] {
  if (persona === "coordinador") return ["coord"];
  if (persona === "voluntario") return [volunteerId];
  return [];
}

export interface Config {
  coefNocturna: number;
  coefFeriado: number;
  coefRiesgo: number;
  umbralExperto: number;
  umbralLider: number;
}

export const DEFAULT_CONFIG: Config = {
  coefNocturna: 1.5,
  coefFeriado: 2,
  coefRiesgo: 1.75,
  umbralExperto: 40,
  umbralLider: 120,
};

export function rankFor(hours: number, cfg: Config): Rank {
  if (hours >= cfg.umbralLider) return "Líder";
  if (hours >= cfg.umbralExperto) return "Experto";
  return "Novato";
}

const RANK_WEIGHT: Record<Rank, number> = { Novato: 0, Experto: 1, Líder: 2 };

/** Puntaje de prioridad: primero rango, luego horas acumuladas. */
export function score(rank: Rank, hours: number): number {
  return RANK_WEIGHT[rank] * 1_000_000 + hours;
}

export interface Point {
  lat: number;
  lng: number;
}

export function distanceM(a: Point, b: Point): number {
  const R = 6_371_000;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function withinCheckinRadius(a: Point, b: Point): boolean {
  return distanceM(a, b) < CHECKIN_RADIUS_M;
}

export function checkinState(startMs: number, nowMs: number): "antes" | "abierto" | "cerrado" {
  if (nowMs < startMs - CHECKIN_BEFORE_MIN * MIN) return "antes";
  if (nowMs > startMs + CHECKIN_AFTER_MIN * MIN) return "cerrado";
  return "abierto";
}

export interface JornadaFlags {
  nocturna: boolean;
  feriado: boolean;
  riesgo: boolean;
}

export function coefFor(flags: JornadaFlags, cfg: Config): number {
  return (
    (flags.nocturna ? cfg.coefNocturna : 1) *
    (flags.feriado ? cfg.coefFeriado : 1) *
    (flags.riesgo ? cfg.coefRiesgo : 1)
  );
}

export function weightedHours(inMs: number, outMs: number, flags: JornadaFlags, cfg: Config) {
  const h = Math.max(0, outMs - inMs) / HOUR;
  return Math.round(h * coefFor(flags, cfg) * 10) / 10;
}

export function meetsRole(volSkills: string[], roleSkillIds: string[]): boolean {
  return roleSkillIds.every((s) => volSkills.includes(s));
}

/** Coincidencia: las habilidades principales (primeras del perfil) pesan más. */
export function matchScore(volSkills: string[], roleSkillIds: string[]): number {
  return roleSkillIds.reduce((acc, s) => {
    const i = volSkills.indexOf(s);
    return acc + (i < 0 ? 0 : MAX_SKILLS - i);
  }, 0);
}

export interface AlgoRole {
  id: string;
  skillIds: string[];
  count: number;
}
export interface AlgoCandidate {
  id: string;
  rank: Rank;
  hours: number;
  skills: string[];
  roleIds: string[];
  available: boolean;
}

export function runAssignment(
  roles: AlgoRole[],
  candidates: AlgoCandidate[],
  taken: Record<string, number> = {},
) {
  const left: Record<string, number> = {};
  for (const r of roles) left[r.id] = r.count - (taken[r.id] ?? 0);
  const sorted = [...candidates].sort(
    (a, b) => score(b.rank, b.hours) - score(a.rank, a.hours),
  );
  const assigned: { id: string; roleId: string }[] = [];
  const waitlist: string[] = [];
  for (const c of sorted) {
    const options = c.available
      ? roles
          .filter(
            (r) => c.roleIds.includes(r.id) && (left[r.id] ?? 0) > 0 && meetsRole(c.skills, r.skillIds),
          )
          .sort((a, b) => matchScore(c.skills, b.skillIds) - matchScore(c.skills, a.skillIds))
      : [];
    const best = options[0];
    if (best) {
      left[best.id] = (left[best.id] ?? 0) - 1;
      assigned.push({ id: c.id, roleId: best.id });
    } else waitlist.push(c.id);
  }
  return { assigned, waitlist };
}

export function canCertify(hours: number): boolean {
  return hours >= CERT_MIN_HOURS;
}

export function confirmDeadline(notifiedAt: number, urgent: boolean): number {
  return notifiedAt + (urgent ? URGENT_CONFIRM_MIN * MIN : CONFIRM_HOURS * HOUR);
}

export function surveyState(endMs: number, nowMs: number): "pronto" | "abierta" | "cerrada" {
  const open = endMs + SURVEY_DELAY_H * HOUR;
  if (nowMs < open) return "pronto";
  if (nowMs > open + SURVEY_DAYS * DAY) return "cerrada";
  return "abierta";
}

export interface Avail {
  id: string;
  type: "recurrente" | "puntual";
  day: number;
  date: string;
  from: string;
  to: string;
}

const hhmm = (d: Date) =>
  `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
export const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function isAvailable(avail: Avail[], startMs: number, endMs: number): boolean {
  const s = new Date(startMs);
  const e = new Date(endMs);
  const sameDay = ymd(s) === ymd(e);
  const from = hhmm(s);
  const to = sameDay ? hhmm(e) : "23:59";
  return avail.some((a) => {
    const dayOk = a.type === "recurrente" ? a.day === s.getDay() : a.date === ymd(s);
    return dayOk && a.from < to && a.to > from;
  });
}

export interface JornadaDraft {
  title: string;
  address: string;
  start: number;
  end: number;
  capacity: number;
  roles: { name: string; skillIds: string[]; count: number }[];
}

/** Validación de una jornada antes de guardarla (HU-04). Lista vacía = válida. */
export function jornadaErrors(j: JornadaDraft, nowMs: number): string[] {
  const e: string[] = [];
  if (j.title.trim().length < 3) e.push("Escribe un título para la jornada.");
  if (j.address.trim().length < 5) e.push("Escribe una dirección válida.");
  if (!(j.start > nowMs)) e.push("La fecha y hora de inicio deben ser futuras.");
  if (!(j.end > j.start)) e.push("La hora de fin debe ser posterior al inicio.");
  if (!(j.capacity >= 1)) e.push("El aforo debe ser de al menos 1 persona.");
  if (j.roles.length === 0) e.push("Agrega al menos un rol.");
  for (const r of j.roles) {
    const n = r.name.trim() || "sin nombre";
    if (!r.name.trim()) e.push("Cada rol necesita un nombre.");
    if (r.skillIds.length === 0) e.push(`El rol «${n}» necesita al menos una habilidad.`);
    if (!(r.count >= 1)) e.push(`El rol «${n}» necesita al menos 1 voluntario.`);
  }
  return e;
}

/** Validación de coeficientes y umbrales de rango (HU-11). */
export function configErrors(c: Config): string[] {
  const e: string[] = [];
  if (![c.coefNocturna, c.coefFeriado, c.coefRiesgo].every((x) => x >= 1))
    e.push("Los coeficientes deben ser iguales o mayores a 1.");
  if (!(c.umbralExperto > 0)) e.push("El umbral de Experto debe ser mayor que 0 horas.");
  if (!(c.umbralLider > c.umbralExperto)) e.push("El umbral de Líder debe ser mayor que el de Experto.");
  return e;
}
