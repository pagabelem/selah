"use client";
import { useState } from "react";
const PRESETS: [string, string][] = [["1", "pendant 1 mois"], ["2", "pendant 2 mois"], ["3", "pendant 3 mois"], ["6", "pendant 6 mois"], ["12", "pendant 1 an"], ["24", "pendant 2 ans"], ["custom", "Durée personnalisée…"], ["until", "Jusqu'à une date précise…"]];
export default function DurationField() {
  const [v, setV] = useState("1");
  return (
    <div className="space-y-2">
      <select name="dur" value={v} onChange={(e) => setV(e.target.value)} className="input">{PRESETS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      {v === "custom" && (
        <div className="flex gap-2">
          <input name="durN" type="number" min={1} max={1000} defaultValue={10} required className="input" />
          <select name="durUnit" defaultValue="jours" className="input"><option value="jours">jours</option><option value="semaines">semaines</option><option value="mois">mois</option><option value="ans">ans</option></select>
        </div>
      )}
      {v === "until" && <input name="endDate" type="date" required className="input" />}
    </div>
  );
}