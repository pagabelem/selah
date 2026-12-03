import Link from "next/link";
import { db, currentUser } from "@/lib/db";
import { createFast2 } from "../actions5";
import OtherSelect from "@/components/OtherSelect";
import Carousel from "@/components/Carousel";
import { FAST_TYPES, FRAMES, dstr, localDate, safeTz } from "@/lib/schedule";
export const dynamic = "force-dynamic";
export default async function Jeune() {
  const u = await currentUser(), today = localDate(new Date(), safeTz(u.timezone));
  const fasts = await db.fast.findMany({ where: { userId: u.id }, orderBy: { startDate: "desc" }, include: { _count: { select: { days: true } } } });
  const n = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5) + 1;
  return (
    <div className="space-y-8">
      <h2 className="gold-text font-serif text-5xl">Jeûnes</h2>
      <form action={createFast2} className="glass grid gap-3 p-6 md:grid-cols-2">
        <input name="theme" placeholder="Thématique (ex. Ouverture de portes)" className="input" />
        <OtherSelect name="kind" options={FAST_TYPES} placeholder="Type de jeûne" />
        <OtherSelect name="frame" options={FRAMES} placeholder="Cadre du jeûne (ex. Jeûne de l'association…)" />
<div className="grid min-w-0 grid-cols-2 gap-2">
  <div className="min-w-0"><label className="mb-1 block text-sm opacity-70">Date de début</label><input name="start" type="date" required className="input min-w-0" /></div>
  <div className="min-w-0"><label className="mb-1 block text-sm opacity-70">Date de fin</label><input name="end" type="date" required className="input min-w-0" /></div>
</div>        <textarea name="goal" placeholder="Objectif du jeûne" className="input md:col-span-2" />
        <button className="btn md:col-span-2">Programmer le jeûne (60 jours max)</button>
      </form>
      <Carousel>{fasts.map((f) => {
        const s = dstr(f.startDate), e = dstr(f.endDate), total = n(s, e), cur = today < s ? 0 : Math.min(total, n(s, today));
        return (
          <Link key={f.id} href={`/jeune/${f.id}`} className="glass block p-6">
            <p className="text-xs uppercase tracking-widest text-gold">{f.kind} · {total} jour(s)</p>
            <h3 className="font-serif text-2xl">{f.theme || f.intention || "Jeûne"}</h3>
            <p className="text-sm opacity-70">{f.frame ?? "—"}</p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-gold" style={{ width: `${(cur / total) * 100}%` }} /></div>
            <p className="mt-2 text-xs opacity-60">{today < s ? `Débute le ${s}` : today > e ? "Terminé" : `Jour ${cur}/${total}`} · {f._count.days} feuille(s) remplie(s)</p>
          </Link>
        );
      })}</Carousel>
      {!fasts.length && <p className="opacity-60">Aucun jeûne programmé.</p>}
    </div>
  );
}
