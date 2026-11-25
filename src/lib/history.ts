// Historial sintético (determinista) de los últimos 12 meses para el tablero de impacto.
import { DAY } from "./rules";

export interface StatRow {
  date: number;
  zone: string;
  skillId: string;
  instrumentId: string;
  instrQty: number;
  participaciones: number;
  bajas: number;
  horas: number;
  jornadas: number;
}

function prng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildHistory(now: number, zones: string[], skillIds: string[], instrumentIds: string[]): StatRow[] {
  const r = prng(20260);
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)]!;
  const today = Math.floor(now / DAY) * DAY;
  const rows: StatRow[] = [];
  for (let d = 365; d >= 1; d--) {
    const growth = 0.6 + (365 - d) / 520;
    for (let k = 0; k < 2; k++) {
      const part = Math.round((2 + r() * 7) * growth);
      rows.push({
        date: today - d * DAY,
        zone: pick(zones),
        skillId: skillIds[Math.floor(r() * r() * skillIds.length)]!,
        instrumentId: instrumentIds[Math.floor(r() * r() * instrumentIds.length)]!,
        instrQty: 1 + Math.floor(r() * 6),
        participaciones: part,
        bajas: r() < 0.22 ? 1 + Math.floor(r() * 2) : 0,
        horas: Math.round(part * (3 + r() * 2) * 10) / 10,
        jornadas: r() < 0.3 ? 1 : 0,
      });
    }
  }
  return rows;
}
