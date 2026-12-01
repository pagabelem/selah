import { notFound } from "next/navigation";
import { db, currentUser } from "@/lib/db";
import { updateMeeting, deleteSeries } from "../../actions5";
import OtherSelect from "@/components/OtherSelect";
import DeleteButton from "@/components/DeleteButton";
import { MEETING_KINDS, safeTz, localDate, localTime } from "@/lib/schedule";
export const dynamic = "force-dynamic";
export default async function Meeting({ params }: { params: { id: string } }) {
  const u = await currentUser(), tz = safeTz(u.timezone);
  const m = await db.meeting.findFirst({ where: { id: params.id, userId: u.id } });
  if (!m) notFound();
  const next = m.seriesId ? await db.meeting.count({ where: { seriesId: m.seriesId, startsAt: { gte: new Date() } } }) : 0;
  return (
    <div className="space-y-6">
      <p className="text-xs uppercase tracking-widest text-gold">{m.kind}{m.seriesId && ` · 🔁 série (${next} séance(s) à venir)`}</p>
      <h2 className="gold-text font-serif text-5xl">{m.title}</h2>
      <form action={updateMeeting} data-keep data-toast="Modifié ✓" className="glass grid gap-3 p-6 md:grid-cols-2">
        <input type="hidden" name="id" value={m.id} />
        <input name="title" defaultValue={m.title} required className="input" /><OtherSelect name="kind" options={MEETING_KINDS} defaultValue={m.kind} />
        <input name="date" type="date" defaultValue={localDate(m.startsAt, tz)} className="input" />
        <div className="flex gap-2"><input name="time" type="time" defaultValue={localTime(m.startsAt, tz)} className="input" /><input name="endTime" type="time" defaultValue={m.endsAt ? localTime(m.endsAt, tz) : ""} className="input" /></div>
        <input name="place" defaultValue={m.place ?? ""} placeholder="Lieu" className="input" />
        {m.seriesId && <select name="scope" className="input"><option value="one">Cette séance seulement</option><option value="series">Toute la série à venir (titre, type, lieu, notes, heures)</option></select>}
        <textarea name="notes" defaultValue={m.notes ?? ""} placeholder="Notes" className="input md:col-span-2" />
        <button className="btn md:col-span-2">Enregistrer</button>
      </form>
      <div className="flex flex-wrap gap-6">
        <DeleteButton entity="meeting" id={m.id} to="/agenda" label="Supprimer cette séance" />
        {m.seriesId && <DeleteButton action={deleteSeries} id={m.id} label={`Supprimer toute la série à venir (${next})`} />}
      </div>
    </div>
  );
}
