import Link from "next/link";
import { db, currentUser } from "@/lib/db";
import { createMeeting2 } from "../actions5";
import PushButton from "@/components/PushButton";
import OtherSelect from "@/components/OtherSelect";
import { MEETING_KINDS, safeTz, localTime } from "@/lib/schedule";
export const dynamic = "force-dynamic";
const WD: [string, string][] = [["1", "Lun"], ["2", "Mar"], ["3", "Mer"], ["4", "Jeu"], ["5", "Ven"], ["6", "Sam"], ["0", "Dim"]];
const DUR: [number, string][] = [[1, "pendant 1 mois"], [2, "pendant 2 mois"], [3, "pendant 3 mois"], [6, "pendant 6 mois"], [12, "pendant 1 an"], [24, "pendant 2 ans"]];
export default async function Agenda() {
  const u = await currentUser(), tz = safeTz(u.timezone);
  const list = await db.meeting.findMany({ where: { userId: u.id, startsAt: { gte: new Date() } }, orderBy: { startsAt: "asc" }, take: 40 });
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="gold-text font-serif text-5xl">Agenda</h2>
        <div className="flex flex-wrap gap-3"><a href="/agenda/calendrier" className="rounded-full border border-gold/50 px-4 py-2 text-sm text-gold">Calendrier</a><a href="/api/ical" className="rounded-full border border-gold/50 px-4 py-2 text-sm text-gold">iCal</a><PushButton /></div></div>
      <form action={createMeeting2} className="glass grid gap-3 p-6 md:grid-cols-2">
        <p className="text-sm opacity-70 md:col-span-2">Ex. « chaque mardi de 18 h à 20 h pendant 3 mois » : fréquence « Chaque semaine », coche Mar, 18:00 → 20:00, « pendant 3 mois ». Les rappels (1 j, 2 h, 30 min avant) sont créés pour chaque séance.</p>
        <input name="title" required placeholder="Titre (ex. Méditation)" className="input" />
        <OtherSelect name="kind" options={MEETING_KINDS} />
        <select name="freq" className="input"><option value="ONCE">Une seule fois</option><option value="WEEKLY">Chaque semaine (jours cochés)</option><option value="DAILY">Tous les jours</option><option value="MONTHLY">Chaque mois (même date)</option></select>
        <select name="months" className="input">{DUR.map(([n, l]) => <option key={n} value={n}>{l}</option>)}</select>
        <input name="date" type="date" required className="input" />
        <div className="flex gap-2"><input name="time" type="time" required className="input" /><input name="endTime" type="time" className="input" /></div>
        <input name="place" placeholder="Lieu" className="input" />
        <div className="flex flex-wrap items-center gap-3 text-sm">{WD.map(([v, l]) => <label key={v} className="flex items-center gap-1"><input type="checkbox" name="days" value={v} />{l}</label>)}</div>
        <textarea name="notes" placeholder="Notes" className="input md:col-span-2" />
        <button className="btn md:col-span-2">Programmer</button>
      </form>
      {list.map((m, i) => (
        <Link key={m.id} href={`/agenda/${m.id}`} className={`glass block p-5 ${i === 0 ? "ring-1 ring-gold/60" : ""}`}>
          <p className="text-xs uppercase tracking-widest text-gold">{m.kind}{m.seriesId && " · 🔁 récurrent"}</p>
          <h3 className="font-serif text-2xl">{m.title}</h3>
          <p className="opacity-70">{m.startsAt.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: tz })} · {localTime(m.startsAt, tz)}{m.endsAt && `–${localTime(m.endsAt, tz)}`}{m.place && ` · ${m.place}`}</p>
        </Link>
      ))}
      {!list.length && <p className="opacity-60">Rien de programmé.</p>}
    </div>
  );
}
