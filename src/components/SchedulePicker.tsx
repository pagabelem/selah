"use client";
import { useEffect, useRef, useState } from "react";
const PRESETS: [string, string][] = [["1", "pendant 1 mois"], ["2", "pendant 2 mois"], ["3", "pendant 3 mois"], ["6", "pendant 6 mois"], ["12", "pendant 1 an"], ["24", "pendant 2 ans"], ["other", "Autre…"]];
const L = "mb-1 block text-sm opacity-70";
export default function SchedulePicker() {
  const [freq, setFreq] = useState("ONCE");
  const [dur, setDur] = useState("1");
  const ref = useRef<HTMLDivElement>(null);
  const other = freq !== "ONCE" && dur === "other";
  useEffect(() => { // remet l'affichage à zéro quand le formulaire est vidé après l'ajout
    const f = ref.current?.closest("form");
    const reset = () => { setFreq("ONCE"); setDur("1"); };
    f?.addEventListener("reset", reset);
    return () => f?.removeEventListener("reset", reset);
  }, []);
  return (
    <>
      <div ref={ref}>
        <label className={L}>Fréquence</label>
        <select name="freq" value={freq} onChange={(e) => setFreq(e.target.value)} className="input">
          <option value="ONCE">Une seule fois</option><option value="WEEKLY">Chaque semaine (jours cochés)</option><option value="DAILY">Tous les jours</option><option value="MONTHLY">Chaque mois (même date)</option>
        </select>
      </div>
      <div>
        <label className={L}>Durée de la série</label>
        {freq === "ONCE"
          ? <p className="input opacity-60">Séance unique</p>
          : <select name="dur" value={dur} onChange={(e) => setDur(e.target.value)} className="input">{PRESETS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>}
      </div>
      <div className={other ? "grid grid-cols-2 gap-2" : ""}>
        <div>
          <label className={L}>{other ? "Date de début" : "Date de début de l'événement"}</label>
          <input name="date" type="date" required className="input" />
        </div>
        {other && <div><label className={L}>Date de fin</label><input name="endDate" type="date" required className="input" /></div>}
      </div>
    </>
  );
}