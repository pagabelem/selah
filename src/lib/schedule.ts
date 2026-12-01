export const MEETING_KINDS = ["culte", "réunion de prière", "méditation", "séminaire", "cours", "rendez-vous", "jeûne"];
export const FAST_TYPES = ["complet", "partiel", "Daniel", "eau seulement", "médias", "repas du soir"];
export const FRAMES = ["Jeûne personnel", "Jeûne organisé par l'Église", "Jeûne organisé par l'équipe d'évangélisation", "Jeûne organisé par l'intercession de l'Église", "Jeûne organisé par la jeunesse", "Jeûne en famille / en couple"];
export const utcDay = (v: string) => new Date(v + "T00:00:00.000Z");
export const dstr = (d: Date) => d.toISOString().slice(0, 10);
export const addDays = (s: string, n: number) => dstr(new Date(Date.parse(s + "T00:00:00Z") + n * 864e5));
export const addMonths = (s: string, n: number) => {
  const d = new Date(s + "T00:00:00Z"), day = d.getUTCDate();
  d.setUTCMonth(d.getUTCMonth() + n);
  if (d.getUTCDate() !== day) d.setUTCDate(0);
  return dstr(d);
};
export const safeTz = (tz: string) => { try { new Intl.DateTimeFormat("en", { timeZone: tz }); return tz; } catch { return "Africa/Casablanca"; } };
export const localDate = (d: Date, tz: string) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(d);
export const localTime = (d: Date, tz: string) => new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hour12: false }).format(d);
// "2026-12-01" + "18:00" lus dans le fuseau tz => instant UTC correct
export function zonedToUtc(date: string, time: string, tz: string) {
  const guess = new Date(`${date}T${time}:00Z`);
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(guess).map((x) => [x.type, x.value]));
  const asLocal = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
  return new Date(guess.getTime() - (asLocal - guess.getTime()));
}
export function occurrences(start: string, end: string, freq: string, days: number[]) {
  const out: string[] = [], dom = new Date(start + "T00:00:00Z").getUTCDate();
  for (let d = start; d <= end && out.length < 800; d = addDays(d, 1)) {
    const x = new Date(d + "T00:00:00Z");
    if (freq === "ONCE" ? d === start : freq === "DAILY" || (freq === "WEEKLY" && days.includes(x.getUTCDay())) || (freq === "MONTHLY" && x.getUTCDate() === dom)) out.push(d);
  }
  return out;
}
