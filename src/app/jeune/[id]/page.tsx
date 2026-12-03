import Link from "next/link";
import { notFound } from "next/navigation";
import { db, currentUser } from "@/lib/db";
import { saveFastDay, updateFast, fastSummary } from "../../actions5";
import { uploadPoster } from "../poster";
import { signedUrl } from "@/lib/storage";
import OtherSelect from "@/components/OtherSelect";
import DeleteButton from "@/components/DeleteButton";
import { FAST_TYPES, FRAMES, addDays, dstr, localDate, safeTz } from "@/lib/schedule";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const FIELDS: [string, string, boolean][] = [["passage", "Passage de méditation", false], ["prayerSubjects", "Sujets de prière", true], ["prophecy", "Prophéties reçues", true], ["promise", "Promesse reçue (ajoutée à « Promesses »)", true], ["discernment", "Discernement", true], ["revelation", "Révélation", true], ["interpretation", "Interprétation", true], ["dream", "Rêve (ajouté à « Journal »)", true], ["observation", "Observations et prises de notes (enseignements)", true]];
const META: Record<string, { label: string; icon: string; box: string }> = {
  passage: { label: "Passage médité", icon: "📖", box: "border-sky-400/40 bg-sky-400/5" },
  prayerSubjects: { label: "Sujets de prière", icon: "🙏", box: "border-amber-400/40 bg-amber-400/5" },
  prophecy: { label: "Prophétie", icon: "🔥", box: "border-orange-400/40 bg-orange-400/5" },
  revelation: { label: "Révélation", icon: "👁", box: "border-fuchsia-400/40 bg-fuchsia-400/5" },
  promise: { label: "Promesse", icon: "✨", box: "border-emerald-400/40 bg-emerald-400/5" },
  discernment: { label: "Discernement", icon: "🧭", box: "border-violet-400/40 bg-violet-400/5" },
  interpretation: { label: "Interprétation", icon: "💡", box: "border-yellow-300/40 bg-yellow-300/5" },
  dream: { label: "Rêve", icon: "🌙", box: "border-indigo-400/40 bg-indigo-400/5" },
  observation: { label: "Notes et observations", icon: "📝", box: "border-slate-400/40 bg-slate-400/5" },
};
const ORDER = ["passage", "prayerSubjects", "prophecy", "revelation", "promise", "discernment", "interpretation", "dream", "observation"];
function SheetCard({ d, n, date, dreamId, promiseId }: { d: Record<string, string | number | Date | null>; n: number; date: string; dreamId?: string | null; promiseId?: string | null }) {
  const filled = ORDER.filter((k) => d[k]);
  return (
    <article className="glass overflow-hidden !p-0">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-gold/25 to-transparent px-6 py-4">
        <h3 className="font-serif text-3xl">Jour {n} <span className="text-base opacity-60">· {date}</span></h3>
        <div className="flex gap-2 text-xs">
          {d.prayerMinutes ? <span className="rounded-full bg-white/10 px-3 py-1">🙏 {String(d.prayerMinutes)} min</span> : null}
          {d.energy ? <span className="rounded-full bg-white/10 px-3 py-1" title="Énergie du jour">{"●".repeat(Number(d.energy))}{"○".repeat(5 - Number(d.energy))}</span> : null}
        </div>
      </div>
      <div className="space-y-3 p-6">
        {filled.map((k) => (
          <section key={k} className={`rounded-2xl border p-4 ${META[k].box}`}>
            <p className="mb-2 text-xs uppercase tracking-widest opacity-70">{META[k].icon} {META[k].label}</p>
            {k === "passage"
              ? <div className="flex flex-wrap gap-2">{String(d[k]).split(/[;\n]/).map((x) => x.trim()).filter(Boolean).map((x, i) => <span key={i} className="rounded-full bg-sky-400/15 px-3 py-1 text-sm">{x}</span>)}</div>
              : <p className="whitespace-pre-line leading-relaxed">{String(d[k])}</p>}
          </section>
        ))}
        {!filled.length && <p className="opacity-60">Feuille vide.</p>}
        {(dreamId || promiseId) && <p className="text-xs opacity-70">{dreamId && <Link href={`/journal/${dreamId}`} className="mr-4 text-gold">Voir le rêve dans le Journal →</Link>}{promiseId && <Link href="/promesses" className="text-gold">Voir la promesse →</Link>}</p>}
      </div>
    </article>
  );
}
export default async function Fast({ params, searchParams }: { params: { id: string }; searchParams: { day?: string; mode?: string } }) {
  const u = await currentUser(), today = localDate(new Date(), safeTz(u.timezone));
  const f = await db.fast.findFirst({ where: { id: params.id, userId: u.id }, include: { days: { orderBy: { date: "asc" } } } });
  if (!f) notFound();
  const poster = f.posterPath ? await signedUrl(f.posterPath) : null;
  const s = dstr(f.startDate), e = dstr(f.endDate), list: string[] = [];
  for (let d = s; d <= e && list.length < 60; d = addDays(d, 1)) list.push(d);
  const sel = list.includes(searchParams.day ?? "") ? searchParams.day! : list.includes(today) ? today : s;
  const filled = new Map(f.days.map((d) => [dstr(d.date), d]));
  const day = filled.get(sel), num = (ds: string) => list.indexOf(ds) + 1;
  const mode = ["lire", "tout", "ecrire"].includes(searchParams.mode ?? "") ? searchParams.mode! : day ? "lire" : "ecrire";
  const ids = f.days.map((d) => d.id);
  const [dreams, promises] = await Promise.all([
    db.journalEntry.findMany({ where: { userId: u.id, fastDayId: { in: ids } }, select: { id: true, fastDayId: true } }),
    db.promise.findMany({ where: { userId: u.id, fastDayId: { in: ids } }, select: { id: true, fastDayId: true } }),
  ]);
  const dreamOf = new Map(dreams.map((x) => [x.fastDayId, x.id])), promiseOf = new Map(promises.map((x) => [x.fastDayId, x.id]));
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

      <div className="flex flex-wrap gap-2 text-sm">{[["lire", "📖 Lire"], ["tout", "🗂 Tout le jeûne"], ["ecrire", "✍️ Écrire"]].map(([k, l]) => <Link key={k} href={`?mode=${k}&day=${sel}`} className={`rounded-full px-4 py-2 ${mode === k ? "bg-gold text-night" : "glass !rounded-full"}`}>{l}</Link>)}</div>
      {mode !== "tout" && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2">{list.map((d, i) => (
          <Link key={d} href={`?mode=${mode}&day=${d}`} className={`glass !rounded-2xl shrink-0 px-4 py-2 text-center text-sm ${d === sel ? "ring-1 ring-gold text-gold" : ""}`}>J{i + 1}{filled.has(d) && " ✓"}<br /><span className="text-[10px] opacity-60">{d.slice(8)}/{d.slice(5, 7)}</span></Link>
        ))}</div>
      )}

      {mode === "lire" && (day
        ? <><SheetCard d={day} n={num(sel)} date={sel} dreamId={dreamOf.get(day.id)} promiseId={promiseOf.get(day.id)} /><Link href={`?mode=ecrire&day=${sel}`} className="inline-block text-gold">✍️ Modifier cette feuille</Link></>
        : <div className="glass p-6 text-center"><p className="opacity-70">Pas encore de feuille pour le jour {num(sel)}.</p><Link href={`?mode=ecrire&day=${sel}`} className="btn mt-3 inline-block">Remplir cette feuille</Link></div>)}

      {mode === "tout" && (f.days.length
        ? <div className="space-y-6">{f.days.map((d) => <SheetCard key={d.id} d={d} n={num(dstr(d.date))} date={dstr(d.date)} dreamId={dreamOf.get(d.id)} promiseId={promiseOf.get(d.id)} />)}</div>
        : <p className="opacity-60">Aucune feuille remplie pour le moment.</p>)}

      {mode === "ecrire" && (
        <form key={sel} action={saveFastDay} data-keep data-toast="Feuille du jour enregistrée ✓" className="glass space-y-3 p-6">
          <input type="hidden" name="fastId" value={f.id} /><input type="hidden" name="date" value={sel} />
          <h3 className="font-serif text-3xl">Feuille du jour {num(sel)} <span className="text-base opacity-60">({sel})</span></h3>
          {FIELDS.map(([k, label, area]) => { const val = (day as Record<string, unknown> | undefined)?.[k] as string | undefined; return (
            <div key={k}><label className="block text-sm opacity-70">{label}</label>{area ? <textarea name={k} rows={3} defaultValue={val ?? ""} className="input" /> : <input name={k} defaultValue={val ?? ""} placeholder="Ex. Ésaïe 58" className="input" />}</div>); })}
          <div className="grid grid-cols-2 gap-3"><div className="min-w-0"><label className="block text-sm opacity-70">Minutes de prière</label><input name="prayerMinutes" type="number" min={0} defaultValue={day?.prayerMinutes ?? ""} className="input" /></div>
            <div className="min-w-0"><label className="block text-sm opacity-70">Énergie du jour (1–5)</label><select name="energy" defaultValue={day?.energy ?? ""} className="input"><option value="">—</option>{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select></div></div>
          <button className="btn">Enregistrer la feuille</button>
          <p className="text-xs opacity-60">Le rêve et la promesse sont enregistrés automatiquement dans « Journal » et « Promesses », à la date de ce jour, avec titre, versets et interprétation proposés par l'IA (à vérifier). Après l'enregistrement, passe sur « 📖 Lire » pour voir la feuille en carte.</p>
        </form>
      )}

      <section className="glass space-y-3 p-6"><h3 className="font-serif text-3xl">Synthèse et interprétation du jeûne</h3>
        {f.summary ? <p className="whitespace-pre-line">{f.summary}</p> : <p className="opacity-60">Remplis tes feuilles, puis demande à l'IA d'analyser l'ensemble du jeûne : fil conducteur, convergences entre rêves, prophéties et promesses, interprétation possible, points de discernement et pas concrets.</p>}
        <form data-toast="Analyse générée ✓" action={fastSummary}><input type="hidden" name="id" value={f.id} /><button className="btn" disabled={!f.days.length}>{f.summary ? "Relancer l'analyse" : "✨ Analyser tout mon jeûne"}</button></form>
        {!f.days.length && <p className="text-xs opacity-60">Remplis au moins une feuille pour lancer l'analyse.</p>}
        <p className="text-xs opacity-60">Le contenu de tes feuilles est envoyé à l'IA au moment du clic. Ce sont des pistes de réflexion à confronter à la Parole, à la prière et à tes responsables spirituels, pas des certitudes.</p></section>

      <details className="glass p-6"><summary className="cursor-pointer text-gold">Modifier ce jeûne</summary>
        <form action={updateFast} data-keep className="mt-4 grid gap-3 md:grid-cols-2"><input type="hidden" name="id" value={f.id} />
          <input name="theme" defaultValue={f.theme ?? ""} placeholder="Thématique" className="input" /><OtherSelect name="kind" options={FAST_TYPES} defaultValue={f.kind} />
          <OtherSelect name="frame" options={FRAMES} defaultValue={f.frame ?? FRAMES[0]} />
          <div className="grid min-w-0 grid-cols-2 gap-2">
            <div className="min-w-0"><label className="mb-1 block text-sm opacity-70">Date de début</label><input name="start" type="date" defaultValue={s} required className="input min-w-0" /></div>
            <div className="min-w-0"><label className="mb-1 block text-sm opacity-70">Date de fin</label><input name="end" type="date" defaultValue={e} required className="input min-w-0" /></div>
          </div>
          <textarea name="goal" defaultValue={f.intention ?? ""} placeholder="Objectif" className="input md:col-span-2" /><button className="btn md:col-span-2">Enregistrer</button></form></details>
      <DeleteButton entity="fast" id={f.id} to="/jeune" label="Supprimer ce jeûne et ses feuilles" />
    </div>
  );
}