"use server";
import { randomUUID } from "crypto";
import { db, currentUser } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { askAI } from "@/lib/ai";
import { addDays, addMonths, localDate, occurrences, safeTz, utcDay, zonedToUtc } from "@/lib/schedule";
const s = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const redo = () => { revalidatePath("/agenda"); revalidatePath("/agenda/calendrier"); };

export async function createMeeting2(fd: FormData) {
  const u = await currentUser(), tz = safeTz(u.timezone), start = s(fd, "date"), time = s(fd, "time"), endTime = s(fd, "endTime"), title = s(fd, "title");
  if (!title || !start || !time) return;
const freq = s(fd, "freq") || "ONCE", dur = s(fd, "dur") || "1";
let end = start;
if (freq !== "ONCE") {
  if (dur === "until") end = s(fd, "endDate") || start;
  else if (dur === "custom") {
    const n = Math.max(1, Math.min(Number(s(fd, "durN")) || 1, 1000)), unit = s(fd, "durUnit");
    end = unit === "jours" ? addDays(start, n - 1) : unit === "semaines" ? addDays(start, n * 7 - 1) : unit === "ans" ? addDays(addMonths(start, n * 12), -1) : addDays(addMonths(start, n), -1);
  } else end = addDays(addMonths(start, Number(dur) || 1), -1);
}
if (end < start) return;

let days = fd.getAll("days").map(Number);
  if (freq === "WEEKLY" && !days.length) days = [new Date(start + "T00:00:00Z").getUTCDay()];
  const dates = occurrences(start, end, freq, days);
  if (!dates.length) return;
  const seriesId = freq === "ONCE" ? null : randomUUID();
  const rows = dates.map((d) => ({ id: randomUUID(), userId: u.id, title, kind: s(fd, "kind") || "culte", place: s(fd, "place") || null, notes: s(fd, "notes") || null, startsAt: zonedToUtc(d, time, tz), endsAt: endTime ? zonedToUtc(d, endTime, tz) : null, seriesId, recurrence: freq === "ONCE" ? null : freq }));
  await db.meeting.createMany({ data: rows });
  await db.reminder.createMany({ data: rows.flatMap((r) => [1440, 120, 30].map((minutesBefore) => ({ meetingId: r.id, minutesBefore }))) });
  redo();
}
export async function updateMeeting(fd: FormData) {
  const u = await currentUser(), tz = safeTz(u.timezone), id = s(fd, "id"), time = s(fd, "time"), endTime = s(fd, "endTime");
  const m = await db.meeting.findFirst({ where: { id, userId: u.id } });
  if (!m) return;
  const data = { title: s(fd, "title") || m.title, kind: s(fd, "kind") || m.kind, place: s(fd, "place") || null, notes: s(fd, "notes") || null };
  if (s(fd, "scope") === "series" && m.seriesId) {
    const occ = await db.meeting.findMany({ where: { seriesId: m.seriesId, userId: u.id, startsAt: { gte: new Date() } } });
    await db.$transaction(occ.map((o) => { const d = localDate(o.startsAt, tz); return db.meeting.update({ where: { id: o.id }, data: { ...data, ...(time ? { startsAt: zonedToUtc(d, time, tz) } : {}), endsAt: endTime ? zonedToUtc(d, endTime, tz) : null } }); }));
  } else {
    const d = s(fd, "date") || localDate(m.startsAt, tz);
    await db.meeting.update({ where: { id }, data: { ...data, startsAt: time ? zonedToUtc(d, time, tz) : m.startsAt, endsAt: endTime ? zonedToUtc(d, endTime, tz) : null } });
    await db.reminder.updateMany({ where: { meetingId: id }, data: { sentAt: null } });
  }
  redo(); revalidatePath(`/agenda/${id}`);
}
export async function deleteSeries(fd: FormData) {
  const u = await currentUser(), m = await db.meeting.findFirst({ where: { id: s(fd, "id"), userId: u.id } });
  if (m?.seriesId) await db.meeting.deleteMany({ where: { seriesId: m.seriesId, userId: u.id, startsAt: { gte: new Date() } } });
  redo(); redirect("/agenda");
}

export async function createFast2(fd: FormData) {
  const u = await currentUser(), start = s(fd, "start"), end = s(fd, "end");
  if (!start || !end || end < start) return;
  const cap = addDays(start, 59); // 60 jours maximum
  const f = await db.fast.create({ data: { userId: u.id, kind: s(fd, "kind") || "complet", theme: s(fd, "theme") || null, intention: s(fd, "goal") || null, frame: s(fd, "frame") || "Jeûne personnel", startDate: utcDay(start), endDate: utcDay(end < cap ? end : cap) } });
  redirect(`/jeune/${f.id}`);
}
export async function updateFast(fd: FormData) {
  const u = await currentUser(), id = s(fd, "id"), start = s(fd, "start"), end = s(fd, "end");
  if (!start || !end || end < start) return;
  await db.fast.updateMany({ where: { id, userId: u.id }, data: { kind: s(fd, "kind"), theme: s(fd, "theme") || null, intention: s(fd, "goal") || null, frame: s(fd, "frame"), startDate: utcDay(start), endDate: utcDay(end) } });
  revalidatePath(`/jeune/${id}`); revalidatePath("/jeune");
}

async function enrich(userId: string, fn: string, prompt: string, shape: string) {
  if (!process.env.OPENAI_API_KEY) return null;
  try {
    const raw = await askAI(userId, fn, prompt, `Tu es un assistant pastoral sobre et bienveillant. Réponds UNIQUEMENT en JSON : ${shape}`);
    return JSON.parse(raw.replace(/```json|```/g, "").trim());
  } catch { return null; }
}
export async function saveFastDay(fd: FormData) {
  const u = await currentUser(), fastId = s(fd, "fastId"), date = s(fd, "date");
  const fast = await db.fast.findFirst({ where: { id: fastId, userId: u.id } });
  if (!fast) return;
  const f = (k: string) => s(fd, k) || null;
  const data = { passage: f("passage"), prophecy: f("prophecy"), promise: f("promise"), discernment: f("discernment"), revelation: f("revelation"), interpretation: f("interpretation"), dream: f("dream"), observation: f("observation"), prayerMinutes: Number(s(fd, "prayerMinutes")) || null, energy: Number(s(fd, "energy")) || null };
  const day = await db.fastDay.upsert({ where: { fastId_date: { fastId, date: utcDay(date) } }, update: data, create: { fastId, date: utcDay(date), ...data } });
  const at = new Date(utcDay(date).getTime() + 12 * 3600e3), ctx = `Jeûne « ${fast.theme || fast.kind} »`;
  if (data.dream) {
    const ex = await db.journalEntry.findFirst({ where: { userId: u.id, fastDayId: day.id } });
    if (ex) { if (ex.body !== data.dream) await db.journalEntry.update({ where: { id: ex.id }, data: { body: data.dream } }); }
    else {
      const ai = await enrich(u.id, "fast-dream", `Rêve noté pendant le ${ctx}${fast.intention ? ` (objectif : ${fast.intention})` : ""} :\n${data.dream}`, `{"title":"titre court, 6 mots max","emotions":["2 à 4 émotions"],"verses":["2 références bibliques réelles et pertinentes"],"interpretation":"1 à 2 phrases, piste de réflexion prudente à confronter à la Parole"}`);
      await db.journalEntry.create({ data: { userId: u.id, fastDayId: day.id, type: "REVE", title: ai?.title || data.dream.slice(0, 60), body: data.dream, occurredAt: at, place: ctx, emotions: Array.isArray(ai?.emotions) ? ai.emotions.slice(0, 5) : [], verses: Array.isArray(ai?.verses) ? ai.verses.slice(0, 4) : [], aiInterpretation: ai?.interpretation ?? null } });
    }
  }
  if (data.promise) {
    const ex = await db.promise.findFirst({ where: { userId: u.id, fastDayId: day.id } });
    if (ex) { if (ex.text !== data.promise) await db.promise.update({ where: { id: ex.id }, data: { text: data.promise } }); }
    else {
      const ai = await enrich(u.id, "fast-promise", `Promesse reçue pendant le ${ctx} (passage médité : ${data.passage ?? "non précisé"}) :\n${data.promise}`, `{"verse":"référence biblique d'appui réelle, ou null","context":"1 phrase de contexte"}`);
      await db.promise.create({ data: { userId: u.id, fastDayId: day.id, text: data.promise, receivedAt: at, verse: ai?.verse || data.passage, context: ai?.context || ctx, status: "RECUE" } });
    }
  }
  revalidatePath(`/jeune/${fastId}`); revalidatePath("/journal"); revalidatePath("/promesses");
}


const KEYS = [["passage", "Passage médité"], ["prophecy", "Prophétie reçue"], ["promise", "Promesse"], ["discernment", "Discernement"], ["revelation", "Révélation"], ["interpretation", "Interprétation personnelle"], ["dream", "Rêve"], ["observation", "Observation"]] as const;
export async function fastSummary(fd: FormData) {
  const u = await currentUser();
  const fast = await db.fast.findFirst({ where: { id: s(fd, "id"), userId: u.id }, include: { days: { orderBy: { date: "asc" } } } });
  if (!fast || !fast.days.length) return;
  const txt = fast.days.map((d, i) => {
    const meta = [d.prayerMinutes && `${d.prayerMinutes} min de prière`, d.energy && `énergie ${d.energy}/5`].filter(Boolean).join(", ");
    const parts = KEYS.filter(([k]) => d[k]).map(([k, l]) => `  - ${l} : ${d[k]}`);
    return `Jour ${i + 1} (${d.date.toISOString().slice(0, 10)})${meta ? ` — ${meta}` : ""}\n${parts.join("\n") || "  (feuille vide)"}`;
  }).join("\n\n");
  const prompt = `Voici le contenu complet d'un jeûne.\nThématique : ${fast.theme ?? "—"} | Objectif : ${fast.intention ?? "—"} | Cadre : ${fast.frame ?? "—"} | Type : ${fast.kind}\n\n${txt}\n\nRédige en français (tutoiement) une SYNTHÈSE ET INTERPRÉTATION de l'ensemble du jeûne, en 5 parties, chaque titre seul sur sa ligne et précédé de « ▸ » (pas de markdown) :\n▸ Fil conducteur\n▸ Convergences (liens entre rêves, prophéties, promesses, révélations et passages médités, en citant les jours)\n▸ Interprétation possible (propose 1 à 3 lectures, avec des références bibliques réelles ; dis clairement ce qui est tiré du texte et ce qui est supposition)\n▸ Points de discernement et de prudence (ce qu'il faut confronter à la Parole, à la prière et aux responsables ; ce qui reste incertain)\n▸ Pas concrets et axes de prière\nReste fidèle aux notes, n'invente aucun événement ni prédiction, et ne présente rien comme certain.`;
  const out = await askAI(u.id, "fast-summary", prompt);
  if (out.startsWith("L'assistant est indisponible")) return; // on ne remplace pas une synthèse existante par un message d'erreur
  await db.fast.update({ where: { id: fast.id }, data: { summary: out } });
  revalidatePath(`/jeune/${fast.id}`);
}
