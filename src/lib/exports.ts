// Descargas en el navegador: constancia PDF y tablas a Excel/PDF.
import { BRAND } from "./brand";

export interface CertData {
  name: string;
  document: string;
  hours: number;
  rank: string;
  jornadas: number;
  roles: string[];
}

export async function downloadCertificate(c: CertData) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4", orientation: "landscape" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  doc.setFillColor(250, 247, 238);
  doc.rect(0, 0, W, H, "F");
  doc.setDrawColor(36, 92, 66);
  doc.setLineWidth(3);
  doc.rect(28, 28, W - 56, H - 56);
  doc.setLineWidth(0.8);
  doc.rect(38, 38, W - 76, H - 76);
  doc.setTextColor(36, 92, 66);
  doc.setFont("times", "bold");
  doc.setFontSize(16);
  doc.text(BRAND.toUpperCase(), W / 2, 90, { align: "center" });
  doc.setFontSize(34);
  doc.text("Constancia de horas de voluntariado", W / 2, 145, { align: "center" });
  doc.setTextColor(40, 50, 45);
  doc.setFont("times", "normal");
  doc.setFontSize(15);
  doc.text("La organización certifica que", W / 2, 195, { align: "center" });
  doc.setFont("times", "bold");
  doc.setFontSize(30);
  doc.text(c.name, W / 2, 238, { align: "center" });
  doc.setFont("times", "normal");
  doc.setFontSize(15);
  doc.text(`identificado(a) con documento N.º ${c.document}`, W / 2, 265, { align: "center" });
  const body = `ha cumplido un total de ${c.hours.toFixed(1)} horas de servicio voluntario en ${c.jornadas} jornada(s), alcanzando el rango de ${c.rank}.`;
  doc.text(doc.splitTextToSize(body, W - 220) as string[], W / 2, 305, { align: "center" });
  doc.setFontSize(13);
  doc.text(
    doc.splitTextToSize(`Roles desempeñados: ${c.roles.join(", ") || "Apoyo general"}.`, W - 220) as string[],
    W / 2,
    360,
    { align: "center" },
  );
  // sello
  const sx = W - 170;
  const sy = H - 140;
  doc.setDrawColor(190, 110, 60);
  doc.setLineWidth(2);
  doc.circle(sx, sy, 52);
  doc.setLineWidth(0.7);
  doc.circle(sx, sy, 45);
  doc.setTextColor(190, 110, 60);
  doc.setFont("times", "bold");
  doc.setFontSize(10);
  doc.text(BRAND.toUpperCase(), sx, sy - 10, { align: "center" });
  doc.text("SELLO DIGITAL", sx, sy + 6, { align: "center" });
  doc.setFontSize(8);
  doc.text(new Date().toLocaleDateString("es"), sx, sy + 22, { align: "center" });
  // firma
  doc.setTextColor(40, 50, 45);
  doc.setFont("times", "italic");
  doc.setFontSize(22);
  doc.text("Coordinación General", 170, H - 135, { align: "center" });
  doc.setLineWidth(0.8);
  doc.setDrawColor(40, 50, 45);
  doc.line(80, H - 122, 260, H - 122);
  doc.setFont("times", "normal");
  doc.setFontSize(11);
  doc.text(`Firma digital · ${BRAND}`, 170, H - 106, { align: "center" });
  const code = `${c.document.slice(-4)}-${Date.now().toString(36).toUpperCase()}`;
  doc.setFontSize(9);
  doc.text(`Código de verificación: ${code} · Emitida el ${new Date().toLocaleString("es")}`, W / 2, H - 55, {
    align: "center",
  });
  doc.save(`constancia-${c.name.replace(/\s+/g, "-").toLowerCase()}.pdf`);
}

type Row = Record<string, string | number>;

export async function exportExcel(rows: Row[], name: string) {
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), "Reporte");
  XLSX.writeFile(wb, `${name}.xlsx`);
}

export async function exportPdf(rows: Row[], name: string, title: string) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const cols = Object.keys(rows[0] ?? {});
  const W = doc.internal.pageSize.getWidth() - 80;
  const cw = W / Math.max(1, cols.length);
  let y = 60;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text(`${BRAND} · ${title}`, 40, y);
  y += 26;
  const line = (cells: string[], bold: boolean) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(9);
    cells.forEach((c, i) => doc.text(String(c).slice(0, 26), 40 + i * cw, y));
    y += 16;
    if (y > 780) {
      doc.addPage();
      y = 60;
    }
  };
  line(cols, true);
  rows.forEach((r) => line(cols.map((c) => String(r[c] ?? "")), false));
  doc.save(`${name}.pdf`);
}
