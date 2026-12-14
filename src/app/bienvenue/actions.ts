"use server"

import { eq } from "drizzle-orm"
import { db, comptes } from "@/db"
import { compteClerk } from "@/lib/session"
import { nettoyerReponses } from "@/lib/bienvenue"

/** Enregistre les réponses (même vides si tout a été passé) : le questionnaire ne revient plus. */
export async function terminerBienvenue(reponses: unknown) {
  const compte = await compteClerk()
  if (!compte) return { ok: false }
  await db.update(comptes).set({ profil: nettoyerReponses(reponses), bienvenueLe: new Date() }).where(eq(comptes.id, compte.id))
  return { ok: true }
}
