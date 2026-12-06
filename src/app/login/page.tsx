import Image from "next/image";
import Link from "next/link";
import { login, register } from "./actions";
const msg: Record<string, string> = { "1": "Identifiants incorrects.", "2": "Inscription impossible (mot de passe ≥ 8 caractères, e-mail unique).", "3": "Compte en attente de validation par l'administrateur.", "4": "Ce compte est bloqué.", "5": "Compte créé : un administrateur doit l'activer avant votre première connexion.", "6": "Mot de passe modifié : tu peux te connecter." };
export default function Login({ searchParams }: { searchParams: { e?: string } }) {
  return (
    <div className="mx-auto mt-16 max-w-md space-y-6 text-center">
      <Image src="/logo-full.png" alt="Selah — Méditer, Prier, Grandir" width={1200} height={800} priority className="mx-auto w-full max-w-sm rounded-3xl ring-1 ring-gold/30" />
      {searchParams.e && <p className={searchParams.e === "6" ? "text-emerald-300" : "text-red-300"}>{msg[searchParams.e]}</p>}
      <form action={login} className="glass space-y-3 p-6"><h2 className="font-serif text-2xl">Connexion</h2>
        <input name="email" type="email" required placeholder="E-mail" className="input" /><input name="password" type="password" required placeholder="Mot de passe" className="input" /><button className="btn w-full">Entrer</button>
        <Link href="/mot-de-passe" className="block text-sm text-gold">Mot de passe oublié ou à modifier ?</Link></form>
      <form action={register} className="glass space-y-3 p-6"><h2 className="font-serif text-2xl">Créer un compte</h2>
        <input name="name" placeholder="Prénom" className="input" /><input name="email" type="email" required placeholder="E-mail" className="input" /><input name="password" type="password" required minLength={8} placeholder="Mot de passe (8+)" className="input" /><button className="btn w-full">S'inscrire</button></form>
    </div>
  );
}