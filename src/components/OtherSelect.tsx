"use client";
import { useState } from "react";
// Liste + « Autre… » : un champ libre apparaît automatiquement quand on choisit Autre
export default function OtherSelect({ name, options, defaultValue = "", placeholder = "Précisez…" }: { name: string; options: string[]; defaultValue?: string; placeholder?: string }) {
  const custom = !!defaultValue && !options.includes(defaultValue);
  const [v, setV] = useState(custom ? "__other" : defaultValue || options[0]);
  return (
    <div className="space-y-2">
      <select value={v} onChange={(e) => setV(e.target.value)} name={v === "__other" ? undefined : name} className="input">
        {options.map((o) => <option key={o} value={o}>{o}</option>)}<option value="__other">Autre…</option>
      </select>
      {v === "__other" && <input name={name} required defaultValue={custom ? defaultValue : ""} placeholder={placeholder} className="input" autoFocus />}
    </div>
  );
}
