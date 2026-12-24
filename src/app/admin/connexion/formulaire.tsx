"use client";

import { useActionState } from "react";
import { seConnecter } from "./actions";

export function FormulaireConnexion() {
  const [erreur, action, envoi] = useActionState(seConnecter, "");
  return (
    <form action={action} className="mt-4">
      <label htmlFor="motdepasse" className="mb-1.5 block text-sm font-bold">Mot de passe</label>
      <input id="motdepasse" name="motdepasse" type="password" autoComplete="current-password" required className="champ" aria-invalid={Boolean(erreur)} aria-describedby="erreur-connexion" />
      <p id="erreur-connexion" role="alert" className="mt-2 text-sm text-erreur empty:hidden">{erreur}</p>
      <button type="submit" disabled={envoi} className="bouton mt-4 w-full">{envoi ? "Connexion…" : "Se connecter"}</button>
    </form>
  );
}
