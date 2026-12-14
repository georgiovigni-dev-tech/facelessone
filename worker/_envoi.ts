import { readFileSync } from "node:fs"
import { deposerSurR2, reglagesR2 } from "@/lib/r2"
const main = async () => {
  const r = await reglagesR2(); if (!r.ok) throw new Error("R2 incomplet : " + r.manque.join(","))
  const [dir, ...noms] = process.argv.slice(2)
  for (const n of noms) console.log(n, await deposerSurR2(r.r2, `faceless-one/${n}.webp`, readFileSync(`${dir}/${n.replace(/^formats-/, "")}.webp`), "image/webp"))
  process.exit(0)
}
main()
