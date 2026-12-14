import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto"

export function hacherMotDePasse(mdp: string): string {
  const sel = randomBytes(16).toString("hex")
  const hash = scryptSync(mdp, sel, 64).toString("hex")
  return `${sel}:${hash}`
}

export function verifierMotDePasse(mdp: string, stocke: string): boolean {
  const [sel, hash] = stocke.split(":")
  if (!sel || !hash) return false
  const calcule = scryptSync(mdp, sel, 64)
  const attendu = Buffer.from(hash, "hex")
  return attendu.length === calcule.length && timingSafeEqual(attendu, calcule)
}
