// Estado de demostración en el navegador (localStorage). Sin backend.
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  ALERTA_MIN,
  DAY,
  DEFAULT_CONFIG,
  HOUR,
  MIN,
  PREAVISO_MIN,
  canCancelJornada,
  checkinState,
  confirmDeadline,
  isAvailable,
  isRunning,
  meetsRole,
  rankFor,
  runAssignment,
  score,
  weightedHours,
  withinCheckinRadius,
  ymd,
  type Avail,
  type Config,
  type Point,
} from "./rules";

export type { Avail, Config };
export type Persona = "voluntario" | "coordinador" | "admin";
export type JStatus = "Borrador" | "Publicada" | "Cancelada" | "Finalizada";
export type IStatus =
  | "Inscrito"
  | "Pendiente"
  | "Confirmado"
  | "Rechazado"
  | "En espera"
  | "No presentado"
  | "Completado";
export type Provider = "Organización" | "Voluntario";
export type InstrStatus = "Operativo" | "En mantenimiento" | "Fuera de servicio";

export interface Volunteer {
  id: string;
  name: string;
  document: string;
  email: string;
  phone: string;
  address: string;
  zone: string;
  skills: string[];
  interests: string[];
  availability: Avail[];
  hours: number;
  ratings: number[];
  hideEmail: boolean;
  hidePhone: boolean;
  createdAt: number;
  pastJornadas: number;
  pastRoles: string[];
}
export interface Category {
  id: string;
  name: string;
  active: boolean;
}
export interface Skill {
  id: string;
  name: string;
  categoryId: string;
  active: boolean;
}
export interface Instrument {
  id: string;
  name: string;
  category: string;
  description: string;
  status: InstrStatus;
  active: boolean;
}
export interface Role {
  id: string;
  name: string;
  skillIds: string[];
  count: number;
}
export interface JornadaItem {
  instrumentId: string;
  qty: number;
  provider: Provider;
}
export interface Jornada {
  id: string;
  title: string;
  description: string;
  start: number;
  end: number;
  address: string;
  lat: number;
  lng: number;
  zone: string;
  capacity: number;
  nocturna: boolean;
  feriado: boolean;
  riesgo: boolean;
  status: JStatus;
  closeAt: number | null;
  algoRun: boolean;
  roles: Role[];
  items: JornadaItem[];
}
export interface Inscripcion {
  id: string;
  jornadaId: string;
  volunteerId: string;
  appliedRoleIds: string[];
  roleId: string | null;
  status: IStatus;
  notifiedAt: number | null;
  urgent: boolean;
  commitments: string[];
  checkIn: { at: number; lat: number; lng: number } | null;
  checkOutAt: number | null;
  hours: number;
  rating: number | null;
  preaviso: boolean;
  alerted: boolean;
  possibleReplacement: boolean;
  contactNote: string | null;
  createdAt: number;
}
export interface Survey {
  id: string;
  jornadaId: string;
  volunteerId: string;
  organizacion: number;
  comunicacion: number;
  logistica: number;
  comment: string;
  at: number;
}
export interface Notif {
  id: string;
  at: number;
  to: string; // id de voluntario o "coord"
  text: string;
  urgent: boolean;
  read: boolean;
}
export type AuditKind = "asignacion" | "asistencia" | "incidencia" | "ciclo" | "confirmacion" | "rango";
export interface Audit {
  id: string;
  at: number;
  jornadaId: string | null;
  kind: AuditKind;
  text: string;
}
export interface DB {
  session: { persona: Persona; volunteerId: string };
  config: Config;
  categories: Category[];
  skills: Skill[];
  instruments: Instrument[];
  volunteers: Volunteer[];
  jornadas: Jornada[];
  inscripciones: Inscripcion[];
  surveys: Survey[];
  notifs: Notif[];
  audit: Audit[];
}

export const ZONES = ["Norte", "Centro", "Sur", "Oriente", "Occidente"];
export const INTERESTS = [
  "Niñez",
  "Adulto mayor",
  "Medio ambiente",
  "Salud",
  "Educación",
  "Emergencias",
  "Animales",
  "Cultura",
];
export const INSTR_CATEGORIES = [
  "Infraestructura",
  "Salud",
  "Sonido",
  "Herramientas",
  "Protección",
  "Hidratación",
];
export const DAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

export const uid = () => Math.random().toString(36).slice(2, 10);

/* ---------- datos de ejemplo ---------- */
function seed(now: number): DB {
  const at = (days: number, hour: number) => {
    const d = new Date(now + days * DAY);
    d.setHours(hour, 0, 0, 0);
    return d.getTime();
  };
  const j1s = at(5, 8);
  const j2s = now - 35 * MIN;
  const j3s = now + 20 * MIN;
  const j4s = at(3, 14);
  const j5s = now - 2 * DAY - 5 * HOUR;
  const j6s = at(10, 9);
  const starts = [j1s, j2s, j3s, j4s, j6s];
  const avail = (): Avail[] => [
    { id: uid(), type: "recurrente", day: 6, date: "", from: "09:00", to: "13:00" },
    ...[...new Set(starts.map((s) => ymd(new Date(s))))].map(
      (date): Avail => ({ id: uid(), type: "puntual", day: 0, date, from: "00:00", to: "23:59" }),
    ),
  ];
  const cats = ["Salud", "Educación", "Logística", "Ambiente", "Comunicación"].map((name, i) => ({
    id: `c${i + 1}`,
    name,
    active: true,
  }));
  const sk = (n: number, name: string, c: number, active = true): Skill => ({
    id: `s${n}`,
    name,
    categoryId: `c${c}`,
    active,
  });
  const skills = [
    sk(1, "Primeros auxilios", 1),
    sk(2, "Enfermería", 1),
    sk(3, "Apoyo psicosocial", 1),
    sk(4, "Tutoría escolar", 2),
    sk(5, "Alfabetización", 2),
    sk(6, "Recreación infantil", 2),
    sk(7, "Conducción", 3),
    sk(8, "Cocina comunitaria", 3),
    sk(9, "Montaje de carpas", 3),
    sk(10, "Reforestación", 4),
    sk(11, "Reciclaje", 4),
    sk(12, "Fotografía", 5),
    sk(13, "Lengua de señas", 5),
    sk(14, "Radiocomunicación", 5, false),
  ];
  const vol = (
    n: number,
    name: string,
    zone: string,
    sk_: number[],
    hours: number,
    ratings: number[],
    interests: string[],
  ): Volunteer => ({
    id: `v${n}`,
    name,
    document: String(1020300400 + n * 7919),
    email: `${name.split(" ")[0]!.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")}@correo.org`,
    phone: `300 55${n} ${1000 + n * 37}`,
    address: `Calle ${10 + n * 3} # ${n + 4}-2${n % 10}`,
    zone,
    skills: sk_.map((x) => `s${x}`),
    interests,
    availability: avail(),
    hours,
    ratings,
    hideEmail: n % 3 === 0,
    hidePhone: n % 2 === 0,
    createdAt: now - (400 - n * 25) * DAY,
    pastJornadas: Math.max(1, Math.round(hours / 4.5)),
    pastRoles: ["Apoyo general", "Logística"].slice(0, hours > 30 ? 2 : 1),
  });
  const volunteers = [
    vol(1, "Valentina Rojas", "Centro", [1, 10, 4, 12], 46, [5, 4, 5, 4], ["Salud", "Medio ambiente"]),
    vol(2, "Andrés Castaño", "Norte", [2, 1, 3], 152, [5, 5, 4, 5], ["Salud", "Emergencias"]),
    vol(3, "Camila Ortiz", "Sur", [10, 11, 9], 88, [4, 5, 5], ["Medio ambiente"]),
    vol(4, "Julián Pardo", "Occidente", [7, 9, 8], 12, [4, 3], ["Emergencias"]),
    vol(5, "María Fernanda Lozano", "Centro", [4, 5, 6], 131, [5, 5, 5], ["Educación", "Niñez"]),
    vol(6, "Sebastián Niño", "Oriente", [1, 9, 7], 6, [4], ["Salud"]),
    vol(7, "Daniela Quintero", "Norte", [10, 12, 11], 34, [4, 4], ["Medio ambiente", "Cultura"]),
    vol(8, "Felipe Arango", "Sur", [8, 9, 11], 61, [5, 4, 4], ["Adulto mayor"]),
    vol(9, "Paula Mejía", "Centro", [3, 13, 6], 23, [5], ["Niñez", "Cultura"]),
    vol(10, "Tomás Beltrán", "Occidente", [1, 2, 10], 9, [3, 4], ["Salud", "Animales"]),
    vol(11, "Isabela Ruiz", "Oriente", [5, 4, 12], 44, [4, 5], ["Educación"]),
    vol(12, "Nicolás Herrera", "Norte", [10, 9, 1], 3, [], ["Medio ambiente"]),
  ];
  const ins_ = (n: number, name: string, category: string, description: string, status: InstrStatus = "Operativo"): Instrument => ({
    id: `i${n}`,
    name,
    category,
    description,
    status,
    active: true,
  });
  const instruments = [
    ins_(1, "Carpa 3x3", "Infraestructura", "Carpa plegable con laterales"),
    ins_(2, "Kit de primeros auxilios", "Salud", "Botiquín completo tipo B"),
    ins_(3, "Parlante portátil", "Sonido", "Con batería y micrófono"),
    ins_(4, "Palas", "Herramientas", "Pala redonda de mango largo"),
    ins_(5, "Guantes de trabajo", "Protección", "Par de guantes de carnaza"),
    ins_(6, "Megáfono", "Sonido", "25 W con sirena"),
    ins_(7, "Mesas plegables", "Infraestructura", "Mesa de 1,80 m"),
    ins_(8, "Termos de agua", "Hidratación", "Termo de 20 litros"),
    ins_(9, "Chalecos reflectivos", "Protección", "Talla única", "En mantenimiento"),
  ];
  const role = (id: string, name: string, s: number[], count: number): Role => ({
    id,
    name,
    skillIds: s.map((x) => `s${x}`),
    count,
  });
  const item = (i: number, qty: number, provider: Provider): JornadaItem => ({
    instrumentId: `i${i}`,
    qty,
    provider,
  });
  const jor = (j: Partial<Jornada> & Pick<Jornada, "id" | "title" | "start" | "end" | "roles">): Jornada => ({
    description: "",
    address: "Parque principal",
    lat: 4.6486,
    lng: -74.0628,
    zone: "Centro",
    capacity: 40,
    nocturna: false,
    feriado: false,
    riesgo: false,
    status: "Publicada",
    closeAt: null,
    algoRun: false,
    items: [],
    ...j,
  });
  const jornadas: Jornada[] = [
    jor({
      id: "j1",
      title: "Jornada de salud comunitaria",
      description: "Toma de tensión, vacunación y orientación en salud para familias del barrio.",
      start: j1s,
      end: j1s + 5 * HOUR,
      address: "Salón comunal La Esperanza, Cra 12 # 45-10",
      zone: "Sur",
      lat: 4.5791,
      lng: -74.1302,
      capacity: 120,
      closeAt: at(2, 18),
      roles: [
        role("j1r1", "Atención básica", [1], 2),
        role("j1r2", "Enfermería", [2], 1),
        role("j1r3", "Montaje", [9], 2),
      ],
      items: [item(1, 3, "Organización"), item(2, 4, "Organización"), item(7, 4, "Organización"), item(8, 2, "Voluntario")],
    }),
    jor({
      id: "j2",
      title: "Reforestación en el cerro",
      description: "Siembra de 300 árboles nativos junto a la comunidad.",
      start: j2s,
      end: j2s + 4 * HOUR,
      address: "Entrada sendero Las Moyas",
      zone: "Oriente",
      lat: 4.6701,
      lng: -74.0402,
      capacity: 60,
      riesgo: true,
      algoRun: true,
      roles: [role("j2r1", "Siembra", [10], 3), role("j2r2", "Logística", [9], 1)],
      items: [item(4, 10, "Organización"), item(5, 12, "Voluntario"), item(8, 3, "Voluntario")],
    }),
    jor({
      id: "j3",
      title: "Entrega de alimentos",
      description: "Preparación y entrega de 200 raciones calientes.",
      start: j3s,
      end: j3s + 4 * HOUR,
      address: "Comedor comunitario San Martín, Cl 24 # 5-60",
      zone: "Centro",
      capacity: 200,
      algoRun: true,
      roles: [
        role("j3r1", "Cocina", [8], 1),
        role("j3r2", "Punto de primeros auxilios", [1], 2),
        role("j3r3", "Conducción", [7], 1),
      ],
      items: [item(7, 6, "Organización"), item(2, 1, "Voluntario"), item(8, 2, "Organización")],
    }),
    jor({
      id: "j4",
      title: "Brigada de refuerzo escolar",
      description: "Tutorías de lectura y matemáticas para niños de primaria.",
      start: j4s,
      end: j4s + 3 * HOUR,
      address: "Biblioteca pública El Tintal",
      zone: "Occidente",
      lat: 4.6447,
      lng: -74.1549,
      capacity: 50,
      algoRun: true,
      roles: [role("j4r1", "Tutor", [4], 2), role("j4r2", "Registro fotográfico", [12], 1)],
      items: [item(7, 2, "Organización"), item(3, 1, "Voluntario"), item(8, 2, "Voluntario")],
    }),
    jor({
      id: "j5",
      title: "Limpieza de la ronda del río",
      description: "Recolección y separación de residuos en la ribera.",
      start: j5s,
      end: j5s + 4 * HOUR,
      address: "Puente de la 80 con río",
      zone: "Norte",
      lat: 4.7012,
      lng: -74.0921,
      capacity: 80,
      status: "Finalizada",
      algoRun: true,
      roles: [role("j5r1", "Recolección", [11], 3), role("j5r2", "Primeros auxilios", [1], 1)],
      items: [item(5, 20, "Organización"), item(2, 1, "Organización"), item(6, 1, "Organización")],
    }),
    jor({
      id: "j6",
      title: "Taller de reciclaje en casa",
      description: "Taller práctico para vecinos sobre separación en la fuente.",
      start: j6s,
      end: j6s + 3 * HOUR,
      address: "Casa de la cultura, Cl 8 # 3-15",
      zone: "Centro",
      capacity: 35,
      status: "Borrador",
      roles: [role("j6r1", "Facilitador", [11], 2)],
    }),
  ];
  const ins = (
    j: string,
    v: number,
    applied: string[],
    roleId: string | null,
    status: IStatus,
    extra: Partial<Inscripcion> = {},
  ): Inscripcion => ({
    id: uid(),
    jornadaId: j,
    volunteerId: `v${v}`,
    appliedRoleIds: applied,
    roleId,
    status,
    notifiedAt: status === "Inscrito" || status === "En espera" ? null : now - 5 * HOUR,
    urgent: false,
    commitments: [],
    checkIn: null,
    checkOutAt: null,
    hours: 0,
    rating: null,
    preaviso: false,
    alerted: false,
    possibleReplacement: false,
    contactNote: null,
    createdAt: now - 3 * DAY,
    ...extra,
  });
  const ci = (j: Jornada, minBefore: number) => ({ at: j.start - minBefore * MIN, lat: j.lat, lng: j.lng });
  const j2 = jornadas[1]!;
  const j5 = jornadas[4]!;
  const done = (v: number, r: string, rating: number | null) =>
    ins("j5", v, [r], r, "Completado", {
      checkIn: ci(j5, 5),
      checkOutAt: j5.end,
      hours: 4.1,
      rating,
    });
  const inscripciones: Inscripcion[] = [
    ins("j1", 2, ["j1r1", "j1r2"], null, "Inscrito"),
    ins("j1", 6, ["j1r1", "j1r3"], null, "Inscrito"),
    ins("j1", 10, ["j1r1", "j1r2"], null, "Inscrito"),
    ins("j1", 4, ["j1r3"], null, "Inscrito"),
    ins("j1", 8, ["j1r3"], null, "Inscrito"),
    ins("j1", 12, ["j1r1", "j1r3"], null, "Inscrito"),
    ins("j1", 3, ["j1r3"], null, "Inscrito"),
    ins("j2", 3, ["j2r1"], "j2r1", "Confirmado", { checkIn: ci(j2, 6), commitments: ["i5"] }),
    ins("j2", 7, ["j2r1"], "j2r1", "Confirmado", { commitments: ["i8"] }),
    ins("j2", 12, ["j2r1"], "j2r1", "Confirmado", { checkIn: ci(j2, 2) }),
    ins("j2", 8, ["j2r2"], "j2r2", "Confirmado", { checkIn: ci(j2, 10), commitments: ["i5"] }),
    ins("j2", 10, ["j2r1"], null, "En espera"),
    ins("j2", 9, ["j2r1"], null, "En espera"),
    ins("j3", 1, ["j3r2"], "j3r2", "Confirmado", { commitments: ["i2"] }),
    ins("j3", 6, ["j3r2"], "j3r2", "Confirmado"),
    ins("j3", 4, ["j3r3"], "j3r3", "Confirmado"),
    ins("j4", 1, ["j4r1", "j4r2"], "j4r1", "Pendiente"),
    ins("j4", 5, ["j4r1"], "j4r1", "Confirmado", { commitments: ["i8"] }),
    ins("j4", 11, ["j4r2", "j4r1"], "j4r2", "Pendiente"),
    ins("j4", 7, ["j4r2"], null, "En espera"),
    done(1, "j5r2", null),
    done(3, "j5r1", 5),
    done(7, "j5r1", null),
    done(8, "j5r1", 4),
  ];
  const surveys: Survey[] = [
    { id: uid(), jornadaId: "j5", volunteerId: "v3", organizacion: 5, comunicacion: 4, logistica: 4, comment: "Muy bien organizada, faltaron bolsas al final.", at: now - 20 * HOUR },
    { id: uid(), jornadaId: "j5", volunteerId: "v8", organizacion: 4, comunicacion: 5, logistica: 3, comment: "", at: now - 12 * HOUR },
  ];
  return {
    session: { persona: "voluntario", volunteerId: "v1" },
    config: { ...DEFAULT_CONFIG },
    categories: cats,
    skills,
    instruments,
    volunteers,
    jornadas,
    inscripciones,
    surveys,
    notifs: [
      { id: uid(), at: now - 5 * HOUR, to: "v1", text: "Fuiste asignada como Tutor en «Brigada de refuerzo escolar». Tienes 48 h para confirmar.", urgent: false, read: false },
      { id: uid(), at: now - 20 * HOUR, to: "v1", text: "Ya puedes responder la encuesta de «Limpieza de la ronda del río».", urgent: false, read: false },
      { id: uid(), at: now - 2 * DAY, to: "coord", text: "«Limpieza de la ronda del río» finalizó. Califica el desempeño de los voluntarios.", urgent: false, read: false },
    ],
    audit: [
      { id: uid(), at: now - 5 * HOUR, jornadaId: "j4", kind: "asignacion", text: "Asignación automática ejecutada: 3 asignados, 1 en lista de espera." },
    ],
  };
}

/* ---------- motor del estado ---------- */
const KEY = "solidarinet-demo-v1";
let state: DB = load();
const serverState = state;
const listeners = new Set<() => void>();

function load(): DB {
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw) as DB;
    } catch {
      /* se usa la semilla */
    }
  }
  return seed(Date.now());
}
function commit(next: DB) {
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* sin almacenamiento */
  }
  listeners.forEach((l) => l());
}
function update<T>(fn: (s: DB) => T): T {
  const next = structuredClone(state);
  const out = fn(next);
  commit(next);
  return out;
}
export const getDB = () => state;
export function useDB(): DB {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => serverState,
  );
}
export function useNow(ms = 15_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}
export function resetDemo() {
  commit(seed(Date.now()));
}

/* ---------- utilidades de lectura ---------- */
export const rankOf = (v: Volunteer, s: DB = state) => rankFor(v.hours, s.config);
export const scoreOf = (v: Volunteer, s: DB = state) => score(rankOf(v, s), v.hours);
export const avgRating = (v: Volunteer) =>
  v.ratings.length ? v.ratings.reduce((a, b) => a + b, 0) / v.ratings.length : 0;
export const requiredTotal = (j: Pick<Jornada, "roles">) => j.roles.reduce((a, r) => a + r.count, 0);
export const skillName = (s: DB, id: string) => s.skills.find((x) => x.id === id)?.name ?? "—";
export const volById = (s: DB, id: string) => s.volunteers.find((v) => v.id === id);
export const jorById = (s: DB, id: string) => s.jornadas.find((j) => j.id === id);
export function waitlistOf(s: DB, jornadaId: string) {
  return s.inscripciones
    .filter((i) => i.jornadaId === jornadaId && i.status === "En espera")
    .map((i) => ({ ins: i, vol: volById(s, i.volunteerId)! }))
    .filter((x) => x.vol)
    .sort((a, b) => scoreOf(b.vol, s) - scoreOf(a.vol, s));
}
export const ACTIVE: IStatus[] = ["Pendiente", "Confirmado", "Completado"];
export const filled = (s: DB, jornadaId: string, roleId: string) =>
  s.inscripciones.filter(
    (i) => i.jornadaId === jornadaId && i.roleId === roleId && ACTIVE.includes(i.status),
  ).length;

/* ---------- helpers internos ---------- */
function notify(s: DB, to: string, text: string, urgent = false) {
  s.notifs.unshift({ id: uid(), at: Date.now(), to, text, urgent, read: false });
}
function log(s: DB, jornadaId: string | null, kind: AuditKind, text: string) {
  s.audit.unshift({ id: uid(), at: Date.now(), jornadaId, kind, text });
}
function offerNext(s: DB, j: Jornada, roleId: string, urgent: boolean) {
  const role = j.roles.find((r) => r.id === roleId);
  if (!role) return;
  const next = waitlistOf(s, j.id).find((x) => meetsRole(x.vol.skills, role.skillIds));
  if (!next) {
    notify(s, "coord", `Sin reemplazo disponible para «${role.name}» en «${j.title}».`, true);
    log(s, j.id, "asignacion", `No hay reemplazo disponible en lista de espera para «${role.name}».`);
    return;
  }
  Object.assign(next.ins, {
    status: "Pendiente",
    roleId,
    notifiedAt: Date.now(),
    urgent,
    possibleReplacement: false,
  });
  notify(
    s,
    next.vol.id,
    `${urgent ? "URGENTE: " : ""}Se liberó un cupo de «${role.name}» en «${j.title}». Confirma tu participación.`,
    urgent,
  );
  log(s, j.id, "asignacion", `Cupo de «${role.name}» ofrecido a ${next.vol.name} (siguiente en lista de espera).`);
}
function finish(s: DB, i: Inscripcion, j: Jornada, outMs: number, auto: boolean) {
  const v = volById(s, i.volunteerId);
  if (!v || !i.checkIn) return;
  const before = rankOf(v, s);
  i.checkOutAt = outMs;
  i.hours = weightedHours(i.checkIn.at, outMs, j, s.config);
  i.status = "Completado";
  v.hours = Math.round((v.hours + i.hours) * 10) / 10;
  log(s, j.id, "asistencia", `${auto ? "Cierre automático" : "Check-out"} de ${v.name}: ${i.hours} h ponderadas.`);
  const after = rankOf(v, s);
  if (after !== before) {
    notify(s, v.id, `¡Felicitaciones! Ascendiste a rango ${after}.`);
    log(s, j.id, "rango", `${v.name} asciende de ${before} a ${after}.`);
  }
}
function algo(s: DB, j: Jornada) {
  const pool = s.inscripciones.filter(
    (i) => i.jornadaId === j.id && (i.status === "Inscrito" || i.status === "En espera"),
  );
  const taken: Record<string, number> = {};
  for (const r of j.roles) taken[r.id] = filled(s, j.id, r.id);
  const out = runAssignment(
    j.roles,
    pool.flatMap((i) => {
      const v = volById(s, i.volunteerId);
      return v
        ? [
            {
              id: i.id,
              rank: rankOf(v, s),
              hours: v.hours,
              skills: v.skills,
              roleIds: i.appliedRoleIds,
              available: isAvailable(v.availability, j.start, j.end),
            },
          ]
        : [];
    }),
    taken,
  );
  for (const a of out.assigned) {
    const i = pool.find((x) => x.id === a.id)!;
    const role = j.roles.find((r) => r.id === a.roleId)!;
    Object.assign(i, { status: "Pendiente", roleId: a.roleId, notifiedAt: Date.now(), urgent: false });
    notify(s, i.volunteerId, `Fuiste asignado como «${role.name}» en «${j.title}». Tienes 48 h para confirmar.`);
  }
  for (const id of out.waitlist) {
    const i = pool.find((x) => x.id === id)!;
    i.status = "En espera";
    i.roleId = null;
  }
  j.algoRun = true;
  log(
    s,
    j.id,
    "asignacion",
    `Asignación automática ejecutada: ${out.assigned.length} asignados, ${out.waitlist.length} en lista de espera.`,
  );
  return out;
}

/* ---------- acciones ---------- */
export const actions = {
  setSession(p: Partial<DB["session"]>) {
    update((s) => void Object.assign(s.session, p));
  },
  setConfig(c: Config) {
    update((s) => void (s.config = c));
  },
  registerVolunteer(data: Pick<Volunteer, "name" | "document" | "email" | "phone" | "address" | "zone" | "skills" | "interests" | "availability">) {
    return update((s) => {
      const v: Volunteer = {
        ...data,
        id: uid(),
        hours: 0,
        ratings: [],
        hideEmail: false,
        hidePhone: false,
        createdAt: Date.now(),
        pastJornadas: 0,
        pastRoles: [],
      };
      s.volunteers.push(v);
      s.session = { persona: "voluntario", volunteerId: v.id };
      notify(s, v.id, "¡Bienvenido! Tu perfil ya participa en las próximas convocatorias.");
      return v.id;
    });
  },
  updateVolunteer(id: string, patch: Partial<Volunteer>) {
    update((s) => {
      const v = volById(s, id);
      if (v) Object.assign(v, patch);
    });
  },
  saveCategory(c: Category) {
    update((s) => {
      const i = s.categories.findIndex((x) => x.id === c.id);
      if (i >= 0) s.categories[i] = c;
      else s.categories.push(c);
    });
  },
  deleteCategory(id: string) {
    return update((s) => {
      if (s.skills.some((k) => k.categoryId === id)) return false;
      s.categories = s.categories.filter((c) => c.id !== id);
      return true;
    });
  },
  saveSkill(k: Skill) {
    update((s) => {
      const i = s.skills.findIndex((x) => x.id === k.id);
      if (i >= 0) s.skills[i] = k;
      else s.skills.push(k);
    });
  },
  /** Solo se elimina si nunca se usó; si tiene historial se desactiva. */
  deleteSkill(id: string) {
    return update((s) => {
      const used =
        s.volunteers.some((v) => v.skills.includes(id)) ||
        s.jornadas.some((j) => j.roles.some((r) => r.skillIds.includes(id)));
      if (used) {
        const k = s.skills.find((x) => x.id === id);
        if (k) k.active = false;
        return false;
      }
      s.skills = s.skills.filter((x) => x.id !== id);
      return true;
    });
  },
  saveInstrument(x: Instrument) {
    update((s) => {
      const i = s.instruments.findIndex((y) => y.id === x.id);
      if (i >= 0) s.instruments[i] = x;
      else s.instruments.push(x);
    });
  },
  deleteInstrument(id: string) {
    return update((s) => {
      const x = s.instruments.find((y) => y.id === id);
      if (s.jornadas.some((j) => j.items.some((it) => it.instrumentId === id))) {
        if (x) x.active = false;
        return false;
      }
      s.instruments = s.instruments.filter((y) => y.id !== id);
      return true;
    });
  },
  saveJornada(j: Jornada) {
    update((s) => {
      const i = s.jornadas.findIndex((x) => x.id === j.id);
      if (i >= 0) s.jornadas[i] = j;
      else {
        s.jornadas.push(j);
        log(s, j.id, "ciclo", "Jornada creada en estado Borrador.");
      }
    });
  },
  setItems(jornadaId: string, items: JornadaItem[]) {
    update((s) => {
      const j = jorById(s, jornadaId);
      if (j) j.items = items;
    });
  },
  publish(jornadaId: string, closeAt: number | null) {
    return update((s) => {
      const j = jorById(s, jornadaId);
      if (!j) return 0;
      j.status = "Publicada";
      j.closeAt = closeAt;
      const match = s.volunteers.filter(
        (v) =>
          j.roles.some((r) => meetsRole(v.skills, r.skillIds)) &&
          isAvailable(v.availability, j.start, j.end),
      );
      match.forEach((v) => notify(s, v.id, `Nueva jornada afín a tu perfil: «${j.title}». ¡Inscríbete!`));
      log(s, j.id, "ciclo", `Jornada publicada. ${match.length} voluntarios afines notificados.`);
      return match.length;
    });
  },
  cancel(jornadaId: string, reason: string) {
    update((s) => {
      const j = jorById(s, jornadaId);
      if (!j || !canCancelJornada(j.status, j.start, Date.now())) return;
      j.status = "Cancelada";
      const affected = s.inscripciones.filter(
        (i) => i.jornadaId === j.id && ["Confirmado", "Pendiente", "En espera", "Inscrito"].includes(i.status),
      );
      affected.forEach((i) =>
        notify(s, i.volunteerId, `«${j.title}» fue cancelada${reason ? `: ${reason}` : ""}. Tu agenda quedó libre.`),
      );
      log(s, j.id, "ciclo", `Jornada cancelada${reason ? ` (${reason})` : ""}. ${affected.length} voluntarios notificados y agendas liberadas.`);
    });
  },
  reprogram(jornadaId: string, start: number, end: number) {
    update((s) => {
      const j = jorById(s, jornadaId);
      if (!j) return;
      j.start = start;
      j.end = end;
      const affected = s.inscripciones.filter(
        (i) => i.jornadaId === j.id && ["Confirmado", "Pendiente", "En espera"].includes(i.status),
      );
      affected.forEach((i) => {
        if (i.status === "Confirmado") {
          i.status = "Pendiente";
          i.notifiedAt = Date.now();
        }
        notify(s, i.volunteerId, `«${j.title}» fue reprogramada. Revisa la nueva fecha y confirma de nuevo.`);
      });
      log(s, j.id, "ciclo", `Jornada reprogramada. ${affected.length} voluntarios notificados; agendas liberadas hasta nueva confirmación.`);
    });
  },
  apply(jornadaId: string, volunteerId: string, roleIds: string[]) {
    update((s) => {
      const j = jorById(s, jornadaId);
      if (!j) return;
      s.inscripciones.push({
        id: uid(),
        jornadaId,
        volunteerId,
        appliedRoleIds: roleIds,
        roleId: null,
        status: j.algoRun ? "En espera" : "Inscrito",
        notifiedAt: null,
        urgent: false,
        commitments: [],
        checkIn: null,
        checkOutAt: null,
        hours: 0,
        rating: null,
        preaviso: false,
        alerted: false,
        possibleReplacement: false,
        contactNote: null,
        createdAt: Date.now(),
      });
    });
  },
  withdraw(insId: string) {
    update((s) => void (s.inscripciones = s.inscripciones.filter((i) => i.id !== insId)));
  },
  runAlgo(jornadaId: string) {
    return update((s) => {
      const j = jorById(s, jornadaId);
      return j ? algo(s, j) : { assigned: [], waitlist: [] };
    });
  },
  /** Reasignación manual. Devuelve un mensaje de error o null. */
  move(insId: string, target: string | "espera"): string | null {
    return update((s) => {
      const i = s.inscripciones.find((x) => x.id === insId);
      const j = i && jorById(s, i.jornadaId);
      const v = i && volById(s, i.volunteerId);
      if (!i || !j || !v) return "No encontrado";
      const fromName = i.roleId ? (j.roles.find((r) => r.id === i.roleId)?.name ?? "—") : "Lista de espera";
      if (target === "espera") {
        if (i.status === "En espera") return null;
        Object.assign(i, { status: "En espera", roleId: null, notifiedAt: null });
        notify(s, v.id, `El coordinador te movió a la lista de espera de «${j.title}».`);
        log(s, j.id, "asignacion", `Cambio manual: ${v.name} pasa de «${fromName}» a Lista de espera.`);
        return null;
      }
      const role = j.roles.find((r) => r.id === target);
      if (!role) return "Rol no encontrado";
      if (i.roleId === role.id) return null;
      if (!meetsRole(v.skills, role.skillIds))
        return `${v.name} no cumple las habilidades requeridas para «${role.name}».`;
      if (filled(s, j.id, role.id) >= role.count)
        return `«${role.name}» está completo. Mueve primero a alguien a la lista de espera.`;
      const wasActive = i.status === "Confirmado" || i.status === "Pendiente";
      i.roleId = role.id;
      if (!wasActive) Object.assign(i, { status: "Pendiente", notifiedAt: Date.now(), urgent: false });
      notify(s, v.id, `El coordinador te asignó el rol «${role.name}» en «${j.title}».`);
      log(s, j.id, "asignacion", `Cambio manual: ${v.name} pasa de «${fromName}» a «${role.name}».`);
      return null;
    });
  },
  respond(insId: string, accept: boolean, commitments: string[] = []) {
    update((s) => {
      const i = s.inscripciones.find((x) => x.id === insId);
      const j = i && jorById(s, i.jornadaId);
      const v = i && volById(s, i.volunteerId);
      if (!i || !j || !v || !i.roleId) return;
      const roleId = i.roleId;
      if (accept) {
        i.status = "Confirmado";
        i.commitments = commitments;
        notify(s, "coord", `${v.name} confirmó su participación en «${j.title}».`);
        log(s, j.id, "confirmacion", `${v.name} confirmó${commitments.length ? ` y llevará ${commitments.length} ítem(s)` : ""}.`);
      } else {
        i.status = "Rechazado";
        notify(s, "coord", `${v.name} rechazó su participación en «${j.title}».`);
        log(s, j.id, "confirmacion", `${v.name} rechazó; se libera el cupo.`);
        offerNext(s, j, roleId, i.urgent || Date.now() > j.start);
      }
    });
  },
  checkIn(insId: string, pos: Point | null, gpsError = "") {
    return update((s): { ok: boolean; msg: string } => {
      const i = s.inscripciones.find((x) => x.id === insId);
      const j = i && jorById(s, i.jornadaId);
      const v = i && volById(s, i.volunteerId);
      if (!i || !j || !v) return { ok: false, msg: "No encontrado" };
      const fail = (msg: string) => {
        log(s, j.id, "incidencia", `Check-in impedido para ${v.name}: ${msg}`);
        return { ok: false, msg };
      };
      if (checkinState(j.start, Date.now()) !== "abierto")
        return fail("fuera de la ventana horaria permitida.");
      if (!pos) return fail(gpsError || "GPS desactivado o sin permiso de ubicación.");
      if (!withinCheckinRadius(pos, j))
        return fail("la ubicación está a más de 200 m del lugar de la jornada.");
      i.checkIn = { at: Date.now(), lat: pos.lat, lng: pos.lng };
      log(s, j.id, "asistencia", `Check-in de ${v.name} en ${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}.`);
      return { ok: true, msg: "Check-in registrado" };
    });
  },
  checkOut(insId: string) {
    update((s) => {
      const i = s.inscripciones.find((x) => x.id === insId);
      const j = i && jorById(s, i.jornadaId);
      if (i && j) finish(s, i, j, Math.min(Date.now(), j.end), false);
    });
  },
  contact(insId: string, outcome: "inasistencia" | "camino") {
    update((s) => {
      const i = s.inscripciones.find((x) => x.id === insId);
      const j = i && jorById(s, i.jornadaId);
      const v = i && volById(s, i.volunteerId);
      if (!i || !j || !v || !i.roleId) return;
      if (outcome === "camino") {
        i.contactNote = "Contactado: indica que va en camino";
        log(s, j.id, "asistencia", `Coordinador contactó a ${v.name}: está en camino. No se libera el cupo.`);
        return;
      }
      i.status = "No presentado";
      i.contactNote = "Confirmó inasistencia";
      log(s, j.id, "asistencia", `${v.name} confirmó inasistencia: marcado «No presentado» y cupo liberado.`);
      offerNext(s, j, i.roleId, true);
    });
  },
  rate(insId: string, n: number) {
    update((s) => {
      const i = s.inscripciones.find((x) => x.id === insId);
      const v = i && volById(s, i.volunteerId);
      if (!i || !v) return;
      if (i.rating !== null) {
        const k = v.ratings.lastIndexOf(i.rating);
        if (k >= 0) v.ratings.splice(k, 1);
      }
      i.rating = n;
      v.ratings.push(n);
    });
  },
  submitSurvey(x: Omit<Survey, "id" | "at">) {
    update((s) => void s.surveys.push({ ...x, id: uid(), at: Date.now() }));
  },
  readNotifs(to: string[]) {
    update((s) => s.notifs.forEach((n) => to.includes(n.to) && (n.read = true)));
  },
};

/**
 * Los datos de ejemplo se guardan con horas fijas: pasadas unas horas ya no queda ninguna
 * jornada en ejecución. Cuando eso ocurre, la jornada de ejemplo en curso vuelve a empezar.
 */
const LIVE_DEMO_ID = "j2";
function reviveLiveDemo(s: DB, now: number): boolean {
  if (s.jornadas.some((j) => isRunning(j.status, j.start, j.end, now))) return false;
  const at = s.jornadas.findIndex((j) => j.id === LIVE_DEMO_ID);
  if (at < 0) return false;
  const fresh = seed(now);
  const j = fresh.jornadas.find((x) => x.id === LIVE_DEMO_ID);
  if (!j) return false;
  const ins = fresh.inscripciones.filter(
    (i) => i.jornadaId === LIVE_DEMO_ID && s.volunteers.some((v) => v.id === i.volunteerId),
  );
  s.jornadas[at] = j;
  s.inscripciones = [...s.inscripciones.filter((i) => i.jornadaId !== LIVE_DEMO_ID), ...ins];
  s.surveys = s.surveys.filter((x) => x.jornadaId !== LIVE_DEMO_ID);
  s.audit = s.audit.filter((a) => a.jornadaId !== LIVE_DEMO_ID);
  return true;
}

/** Procesos automáticos por tiempo (plazos, preavisos, alertas, cierres). */
export function tick(now = Date.now()) {
  const s = structuredClone(state);
  let changed = reviveLiveDemo(s, now);
  for (const j of s.jornadas) {
    if (j.status !== "Publicada") continue;
    if (j.closeAt && now >= j.closeAt && !j.algoRun) {
      algo(s, j);
      changed = true;
    }
    const mine = s.inscripciones.filter((i) => i.jornadaId === j.id);
    for (const i of mine) {
      const v = volById(s, i.volunteerId);
      if (!v) continue;
      if (i.status === "Pendiente" && i.notifiedAt && i.roleId && now > confirmDeadline(i.notifiedAt, i.urgent)) {
        i.status = "Rechazado";
        notify(s, "coord", `${v.name} no respondió a tiempo en «${j.title}»; se liberó su cupo.`);
        log(s, j.id, "confirmacion", `${v.name} no respondió dentro del plazo: se asume rechazo y se libera el cupo.`);
        offerNext(s, j, i.roleId, i.urgent || now > j.start);
        changed = true;
      }
      if (i.status !== "Confirmado" || i.checkIn || !i.roleId) continue;
      const role = j.roles.find((r) => r.id === i.roleId);
      if (!role) continue;
      if (now >= j.start + PREAVISO_MIN * MIN && now < j.end && !i.preaviso) {
        i.preaviso = true;
        const c = waitlistOf(s, j.id).filter((x) => meetsRole(x.vol.skills, role.skillIds));
        c.forEach((x) => {
          x.ins.possibleReplacement = true;
          notify(s, x.vol.id, `Preaviso: podrías ser llamado como reemplazo de «${role.name}» en «${j.title}».`, true);
        });
        log(s, j.id, "asistencia", `Preaviso (15 min sin check-in de ${v.name}): ${c.length} posible(s) reemplazo(s) avisado(s).`);
        changed = true;
      }
      if (now >= j.start + ALERTA_MIN * MIN && now < j.end && !i.alerted) {
        i.alerted = true;
        notify(s, "coord", `${v.name} lleva 30 min sin check-in en «${j.title}». Contáctalo.`, true);
        log(s, j.id, "asistencia", `Alerta al coordinador: ${v.name} sin check-in a los 30 min.`);
        changed = true;
      }
    }
    if (now >= j.end) {
      for (const i of mine) {
        if (i.status !== "Confirmado") continue;
        if (i.checkIn) finish(s, i, j, j.end, true);
        else i.status = "No presentado";
      }
      j.status = "Finalizada";
      notify(s, "coord", `«${j.title}» finalizó. Califica el desempeño de los voluntarios.`);
      log(s, j.id, "ciclo", "Jornada finalizada. La encuesta de satisfacción se enviará en 24 h.");
      changed = true;
    }
  }
  if (changed) commit(s);
}
