import Link from "next/link";
import { requestReset, changePasswordFromLogin } from "./actions";
const err: Record<string, string> = { change: "E-mail ou mot de passe actuel incorrect, ou nouveau mot de passe trop court (8 caractères minimum).", expired: "Ce lien est invalide ou expiré. Refais une demande ci-dessous." };
export default function MotDePasse({ searchParams }: { searchParams: { sent?: string; e?: string } }) {
  return (
    <div className="mx-auto mt-12 max-w-md space-y-6 text-center">
      <h1 className="gold-text font-serif text-5xl">Selah</h1>
      {searchParams.sent && <p className="text-emerald-300">Si un compte existe pour cet e-mail, un message vient d'être envoyé (vérifie aussi les courriers indésirables). Le lien est valable 1 heure.</p>}
      {searchParams.e && <p className="text-red-300">{err[searchParams.e]}</p>}
      <form data-no-toast action={requestReset} className="glass space-y-3 p-6 text-left">
        <h2 className="font-serif text-2xl">Mot de passe oublié</h2>
        <p className="text-sm opacity-70">Entre ton e-mail : tu recevras un lien pour en choisir un nouveau.</p>
        <input name="email" type="email" required placeholder="E-mail" className="input" />
        <button className="btn w-full">Recevoir le lien par e-mail</button>
      </form>
      <form data-no-toast action={changePasswordFromLogin} className="glass space-y-3 p-6 text-left">
        <h2 className="font-serif text-2xl">Modifier mon mot de passe</h2>
        <p className="text-sm opacity-70">Tu connais ton mot de passe actuel ? Change-le ici directement.</p>
        <input name="email" type="email" required placeholder="E-mail" className="input" />
        <input name="current" type="password" required placeholder="Mot de passe actuel" className="input" />
        <input name="password" type="password" required minLength={8} placeholder="Nouveau mot de passe (8+)" className="input" />
        <button className="btn w-full">Modifier</button>
      </form>
      <Link href="/login" className="text-sm text-gold">← Retour à la connexion</Link>
    </div>
  );
}