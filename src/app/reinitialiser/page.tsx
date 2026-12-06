import Link from "next/link";
import { createHash } from "crypto";
import { db } from "@/lib/db";
import { resetPassword } from "../mot-de-passe/actions";
export const dynamic = "force-dynamic";
export default async function Reinitialiser({ searchParams }: { searchParams: { token?: string; e?: string } }) {
  const token = searchParams.token ?? "";
  const t = token ? await db.passwordResetToken.findUnique({ where: { tokenHash: createHash("sha256").update(token).digest("hex") } }) : null;
  const valid = !!t && !t.usedAt && t.expiresAt > new Date();
  return (
    <div className="mx-auto mt-12 max-w-md space-y-6 text-center">
      <h1 className="gold-text font-serif text-5xl">Selah</h1>
      {!valid ? (
        <div className="glass space-y-3 p-6"><p className="text-red-300">Ce lien est invalide ou expiré.</p><Link href="/mot-de-passe" className="btn inline-block">Refaire une demande</Link></div>
      ) : (
        <form data-no-toast action={resetPassword} className="glass space-y-3 p-6 text-left">
          <h2 className="font-serif text-2xl">Nouveau mot de passe</h2>
          {searchParams.e && <p className="text-red-300">Les deux mots de passe doivent être identiques (8 caractères minimum).</p>}
          <input type="hidden" name="token" value={token} />
          <input name="password" type="password" required minLength={8} placeholder="Nouveau mot de passe (8+)" className="input" />
          <input name="confirm" type="password" required minLength={8} placeholder="Confirme le mot de passe" className="input" />
          <button className="btn w-full">Enregistrer</button>
        </form>
      )}
    </div>
  );
}