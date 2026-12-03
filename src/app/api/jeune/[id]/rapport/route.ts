import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } from "docx";
import { db, currentUser } from "@/lib/db";
import { dstr } from "@/lib/schedule";
export const dynamic = "force-dynamic";
type H = (typeof HeadingLevel)[keyof typeof HeadingLevel];
const fr = (d: string) => new Date(d + "T00:00:00Z").toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const h = (text: string, heading: H) => new Paragraph({ text, heading, spacing: { before: 300, after: 120 } });
const lines = (t: string) => t.split("\n").filter((l) => l.trim()).map((l) => new Paragraph({ children: [new TextRun(l)], spacing: { after: 80 } }));
const THEMES = [["passage", "Passages médités"], ["prayerSubjects", "Sujets de prière"], ["prophecy", "Prophéties reçues"], ["promise", "Promesses reçues"], ["discernment", "Discernement"], ["revelation", "Révélations"], ["interpretation", "Interprétations"], ["dream", "Rêves"]] as const;
export async function GET(_: Request, { params }: { params: { id: string } }) {
  const u = await currentUser();
  const f = await db.fast.findFirst({ where: { id: params.id, userId: u.id }, include: { days: { orderBy: { date: "asc" } } } });
  if (!f) return new Response("Introuvable", { status: 404 });
  const s = dstr(f.startDate), e = dstr(f.endDate), total = Math.round((Date.parse(e) - Date.parse(s)) / 864e5) + 1;
  const tag = (d: Date) => `Jour ${Math.round((Date.parse(dstr(d)) - Date.parse(s)) / 864e5) + 1} — ${fr(dstr(d))}`;
  const prayer = f.days.reduce((a, d) => a + (d.prayerMinutes ?? 0), 0);
  const c: Paragraph[] = [
    new Paragraph({ text: f.theme || "Rapport de jeûne", heading: HeadingLevel.TITLE, alignment: AlignmentType.CENTER }),
    new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `${f.kind} · ${f.frame ?? "Jeûne personnel"}`, italics: true })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun(`Du ${fr(s)} au ${fr(e)} (${total} jours) · ${f.days.length} feuille(s) remplie(s)${prayer ? ` · ${Math.round(prayer / 6) / 10} h de prière notées` : ""}`)] }),
  ];
  if (f.intention) c.push(h("Objectif du jeûne", HeadingLevel.HEADING_1), ...lines(f.intention));
  if (f.summary) c.push(h("Synthèse et interprétation", HeadingLevel.HEADING_1), ...lines(f.summary));
  c.push(h("Récapitulatif par thème", HeadingLevel.HEADING_1));
  for (const [k, label] of THEMES) {
    const rows = f.days.filter((d) => d[k]);
    if (!rows.length) continue;
    c.push(h(label, HeadingLevel.HEADING_2));
    for (const d of rows) c.push(new Paragraph({ children: [new TextRun({ text: tag(d.date), bold: true })], spacing: { before: 120 } }), ...lines(d[k]!));
  }
  const notes = f.days.filter((d) => d.observation);
  if (notes.length) {
    c.push(h("Prises de notes et observations, jour par jour", HeadingLevel.HEADING_1));
    for (const d of notes) c.push(h(tag(d.date), HeadingLevel.HEADING_3), ...lines(d.observation!));
  }
  const buf = await Packer.toBuffer(new Document({ creator: "Selah", title: f.theme ?? "Rapport de jeûne", sections: [{ children: c }] }));
  const slug = (f.theme || "jeune").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").slice(0, 40);
  return new Response(new Uint8Array(buf), { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "Content-Disposition": `attachment; filename="rapport-${slug}.docx"` } });
}