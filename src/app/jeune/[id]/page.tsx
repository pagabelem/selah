import Link from "next/link";
import { notFound } from "next/navigation";
import { db, currentUser } from "@/lib/db";
import { saveFastDay, updateFast, fastSummary } from "../../actions5";
import OtherSelect from "@/components/OtherSelect";
import DeleteButton from "@/components/DeleteButton";
import { signedUrl } from "@/lib/storage";
import { uploadPoster } from "../poster";
import { FAST_TYPES, FRAMES, addDays, dstr, localDate, safeTz } from "@/lib/schedule";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const FIELDS: [string, string, boolean][] = [["passage", "Passage de méditation", false], ["prayerSubjects", "Sujets de prière", true], ["prophecy", "Prophéties reçues", true], ["promise", "Promesse reçue (ajoutée à « Promesses »)", true], ["discernment", "Discernement", true], ["revelation", "Révélation", true], ["interpretation", "Interprétation", true], ["dream", "Rêve (ajouté à « Journal »)", true], ["observation", "Observations et prises de notes (enseignements)", true]];
export default async function Fast({ params, searchParams }: { params: { id: string }; searchParams: { day?: string } }) {
  const u = await currentUser(), today = localDate(new Date(), safeTz(u.timezone));
  const f = await db.fast.findFirst({ where: { id: params.id, userId: u.id }, include: { days: true } });
  if (!f) notFound();
  const poster = f.posterPath ? await signedUrl(f.posterPath) : null;
  const s = dstr(f.startDate), e = dstr(f.endDate), list: string[] = [];
  for (let d = s; d <= e && list.length < 60; d = addDays(d, 1)) list.push(d);
  const sel = list.includes(searchParams.day ?? "") ? searchParams.day! : list.includes(today) ? today : s;
  const filled = new Map(f.days.map((d) => [dstr(d.date), d]));
  const day = filled.get(sel);
  const [dream, promise] = day ? await Promise.all([db.journalEntry.findFirst({ where: { userId: u.id, fastDayId: day.id } }), db.promise.findFirst({ where: { userId: u.id, fastDayId: day.id } })]) : [null, null];
  const prayer = f.days.reduce((a, d) => a + (d.prayerMinutes ?? 0), 0), en = f.days.filter((d) => d.energy), avg = en.length ? (en.reduce((a, d) => a + d.energy!, 0) / en.length).toFixed(1) : "—";
  return (
    <div className="space-y-6">
      <Link href="/jeune" className="text-sm text-gold">← Tous les jeûnes</Link>
      <p className="text-xs uppercase tracking-widest text-gold">{f.kind} · {f.frame ?? "—"}</p>
      <h2 className="gold-text font-serif text-5xl">{f.theme || "Jeûne"}</h2>
      
      {f.intention && <p className="glass p-5 font-serif text-xl italic">Objectif : {f.intention}</p>}

      {poster && <img src={poster} alt="Affiche du jeûne" className="max-h-96 rounded-2xl ring-1 ring-gold/40" />}
      <form data-no-toast action={uploadPoster} className="flex flex-wrap items-center gap-3 text-sm">
        <input type="hidden" name="id" value={f.id} />
        <input type="file" name="file" accept="image/jpeg,image/png,image/webp" required className="input !w-auto" />
        <button className="text-gold">{poster ? "Changer l'affiche" : "Ajouter l'affiche du jeûne"}</button>
      </form>
      <a href={`/api/jeune/${f.id}/rapport`} className="btn inline-block">⬇ Télécharger le rapport (Word)</a>



      <div className="grid grid-cols-3 gap-4 text-center">{[[list.length, "jours"], [`${Math.round((prayer / 60) * 10) / 10} h`, "de prière notées"], [avg + "/5", "énergie moyenne"]].map(([n, l]) => <div key={l as string} className="glass p-4"><p className="gold-text font-serif text-4xl">{n}</p><p className="text-sm opacity-70">{l}</p></div>)}</div>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2">{list.map((d, i) => (
        <Link key={d} href={`?day=${d}`} className={`glass !rounded-2xl shrink-0 px-4 py-2 text-center text-sm ${d === sel ? "ring-1 ring-gold text-gold" : ""}`}>J{i + 1}{filled.has(d) && " ✓"}<br /><span className="text-[10px] opacity-60">{d.slice(8)}/{d.slice(5, 7)}</span></Link>
      ))}</div>
      <form key={sel} action={saveFastDay} data-keep data-toast="Feuille du jour enregistrée ✓" className="glass space-y-3 p-6">
        <input type="hidden" name="fastId" value={f.id} /><input type="hidden" name="date" value={sel} />
        <h3 className="font-serif text-3xl">Feuille du jour {list.indexOf(sel) + 1} <span className="text-base opacity-60">({sel})</span></h3>
        {FIELDS.map(([k, label, area]) => { const val = (day as Record<string, unknown> | undefined)?.[k] as string | undefined; return (
          <div key={k}><label className="block text-sm opacity-70">{label}</label>{area ? <textarea name={k} rows={3} defaultValue={val ?? ""} className="input" /> : <input name={k} defaultValue={val ?? ""} placeholder="Ex. Ésaïe 58" className="input" />}</div>); })}
        <div className="grid grid-cols-2 gap-3"><div><label className="block text-sm opacity-70">Minutes de prière</label><input name="prayerMinutes" type="number" min={0} defaultValue={day?.prayerMinutes ?? ""} className="input" /></div>
          <div><label className="block text-sm opacity-70">Énergie du jour (1–5)</label><select name="energy" defaultValue={day?.energy ?? ""} className="input"><option value="">—</option>{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select></div></div>
        <button className="btn">Enregistrer la feuille</button>
        <p className="text-xs opacity-60">Le rêve et la promesse sont enregistrés automatiquement dans vos sections « Journal » et « Promesses », à la date de ce jour, avec titre, versets et interprétation proposés par l'IA (à vérifier).
          {dream && <> <Link href={`/journal/${dream.id}`} className="text-gold">Voir le rêve →</Link></>}{promise && <> <Link href="/promesses" className="text-gold">Voir la promesse →</Link></>}</p>
      </form>
      

      <section className="glass space-y-3 p-6"><h3 className="font-serif text-3xl">Synthèse et interprétation du jeûne</h3>
        {f.summary ? <p className="whitespace-pre-line">{f.summary}</p> : <p className="opacity-60">Remplis tes feuilles, puis demande à l'IA d'analyser l'ensemble du jeûne : fil conducteur, convergences entre rêves, prophéties et promesses, interprétation possible, points de discernement et pas concrets.</p>}
        <form data-toast="Analyse générée ✓" action={fastSummary}><input type="hidden" name="id" value={f.id} /><button className="btn" disabled={!f.days.length}>{f.summary ? "Relancer l'analyse" : "✨ Analyser tout mon jeûne"}</button></form>
        {!f.days.length && <p className="text-xs opacity-60">Remplis au moins une feuille pour lancer l'analyse.</p>}
        <p className="text-xs opacity-60">Le contenu de tes feuilles est envoyé à l'IA au moment du clic. Ce sont des pistes de réflexion à confronter à la Parole, à la prière et à tes responsables spirituels, pas des certitudes.</p></section>

      <details className="glass p-6"><summary className="cursor-pointer text-gold">Modifier ce jeûne</summary>
        <form action={updateFast} data-keep className="mt-4 grid gap-3 md:grid-cols-2"><input type="hidden" name="id" value={f.id} />
          <input name="theme" defaultValue={f.theme ?? ""} placeholder="Thématique" className="input" /><OtherSelect name="kind" options={FAST_TYPES} defaultValue={f.kind} />
          <OtherSelect name="frame" options={FRAMES} defaultValue={f.frame ?? FRAMES[0]} /><div className="flex items-center gap-2"><input name="start" type="date" defaultValue={s} required className="input" /><span>→</span><input name="end" type="date" defaultValue={e} required className="input" /></div>
          <textarea name="goal" defaultValue={f.intention ?? ""} placeholder="Objectif" className="input md:col-span-2" /><button className="btn md:col-span-2">Enregistrer</button></form></details>
      <DeleteButton entity="fast" id={f.id} to="/jeune" label="Supprimer ce jeûne et ses feuilles" />
    </div>
  );
}
