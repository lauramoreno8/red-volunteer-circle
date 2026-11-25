const d = new Intl.DateTimeFormat("es", { weekday: "short", day: "numeric", month: "short" });
const t = new Intl.DateTimeFormat("es", { hour: "2-digit", minute: "2-digit" });
export const fmtDate = (ms: number) => d.format(ms);
export const fmtTime = (ms: number) => t.format(ms);
export const fmtDateTime = (ms: number) => `${d.format(ms)} · ${t.format(ms)}`;
export function toInput(ms: number) {
  const x = new Date(ms - new Date(ms).getTimezoneOffset() * 60_000);
  return x.toISOString().slice(0, 16);
}
export function ago(ms: number, now = Date.now()) {
  const m = Math.round((now - ms) / 60_000);
  if (m < 1) return "ahora";
  if (m < 60) return `hace ${m} min`;
  if (m < 1440) return `hace ${Math.round(m / 60)} h`;
  return `hace ${Math.round(m / 1440)} d`;
}
export function until(ms: number, now = Date.now()) {
  const m = Math.max(0, Math.round((ms - now) / 60_000));
  if (m < 60) return `${m} min`;
  if (m < 2880) return `${Math.floor(m / 60)} h ${m % 60} min`;
  return `${Math.round(m / 1440)} días`;
}
