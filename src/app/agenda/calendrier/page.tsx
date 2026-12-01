import Link from "next/link";
import { db, currentUser } from "@/lib/db";
import { addDays, addMonths, dstr, localDate, localTime, safeTz, utcDay, zonedToUtc } from "@/lib/schedule";
export const dynamic = "force-dynamic";
export default async function Calendrier({ searchParams }: { searchParams: { v?: string; d?: string } }) {
  const u = await currentUser(), tz = safeTz(u.timezone), today = localDate(new Date(), tz);
  const v = searchParams.v === "semaine" ? "semaine" : "mois";
  const base = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.d ?? "") ? searchParams.d! : today;
  const anchor = v === "mois" ? base.slice(0, 8) + "01" : base;
  const start = addDays(anchor, -((new Date(anchor + "T00:00:00Z").getUTCDay() + 6) % 7)), days = v === "mois" ? 42 : 7, end = addDays(start, days);
  const [ms, fasts] = await Promise.all([
    db.meeting.findMany({ where: { userId: u.id, startsAt: { gte: zonedToUtc(start, "00:00", tz), lt: zonedToUtc(end, "00:00", tz) } }, orderBy: { startsAt: "asc" } }),
    db.fast.findMany({ where: { userId: u.id, startDate: { lte: utcDay(end) }, endDate: { gte: utcDay(start) } } }),
  ]);
  const go = (n: number) => `?v=${v}&d=${v === "mois" ? addMonths(base, n) : addDays(base, 7 * n)}`;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="gold-text font-serif text-4xl capitalize">{new Date(base + "T00:00:00Z").toLocaleDateString("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" })}</h2>
        <div className="flex gap-2 text-sm">{[["mois", "Mois"], ["semaine", "Semaine"]].map(([k, l]) => <Link key={k} href={`?v=${k}&d=${base}`} className={`rounded-full px-4 py-2 ${v === k ? "bg-gold text-night" : "glass !rounded-full"}`}>{l}</Link>)}<Link href={go(-1)} className="glass !rounded-full px-4 py-2">←</Link><Link href={go(1)} className="glass !rounded-full px-4 py-2">→</Link></div>
      </div>
      <div className="grid grid-cols-7 gap-2 text-center text-xs opacity-60">{["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"].map((d) => <span key={d}>{d}</span>)}</div>
      <div className="grid grid-cols-7 gap-2">{Array.from({ length: days }, (_, i) => {
        const ds = addDays(start, i), list = ms.filter((m) => localDate(m.startsAt, tz) === ds), fs = fasts.filter((f) => dstr(f.startDate) <= ds && dstr(f.endDate) >= ds);
        return (
          <div key={ds} className={`glass !rounded-xl p-2 ${v === "mois" ? "min-h-24" : "min-h-64"} ${ds === today ? "ring-1 ring-gold" : ""} ${v === "mois" && ds.slice(0, 7) !== base.slice(0, 7) ? "opacity-40" : ""}`}>
            <p className="text-xs opacity-70">{Number(ds.slice(8))}</p>
            {fs.map((f) => <Link key={f.id} href={`/jeune/${f.id}`} className="mt-1 block truncate rounded bg-orange-500/25 px-1 text-[11px]">🔥 {f.theme || f.kind}</Link>)}
            {list.map((m) => <Link key={m.id} href={`/agenda/${m.id}`} className="mt-1 block truncate rounded bg-gold/20 px-1 text-[11px]">{m.seriesId && "🔁 "}{localTime(m.startsAt, tz)} {m.title}</Link>)}
          </div>
        );
      })}</div>
    </div>
  );
}
