// tsc darvozasi (CLEAN-40 qoldig'i): mavjud xatolar scripts/tsc-baseline.txt da (fayl + TS kodi bo'yicha soni),
// BAZADAN KO'P xato chiqsa yiqiladi. Qator raqami hisobga olinmaydi.
//   node scripts/typecheck-new.mjs            tekshirish (exit 1: yangi xato)
//   node scripts/typecheck-new.mjs --update   bazani joriy holatga yozish (eski qarz kamaygach)
import { spawnSync } from "node:child_process"
import { readFileSync, writeFileSync, existsSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const baseFile = join(root, "scripts", "tsc-baseline.txt")
const tsc = join(root, "node_modules", "typescript", "bin", "tsc")

const r = spawnSync(process.execPath, [tsc, "--noEmit", "--pretty", "false"], { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })
if (r.error) { console.error(r.error); process.exit(2) }
const re = /^(.+?)\(\d+,\d+\): error (TS\d+):/
const cur = new Map()
for (const line of (r.stdout || "").split("\n")) {
    const m = re.exec(line)
    if (m) { const k = `${m[1]} ${m[2]}`; cur.set(k, (cur.get(k) || 0) + 1) }
}
if (!cur.size && r.status !== 0 && !(r.stdout || "").includes("error TS")) {
    console.error("tsc kutilmagan holatda tugadi:\n" + r.stdout + r.stderr); process.exit(2)
}
if (process.argv.includes("--update")) {
    const body = [...cur].sort().map(([k, n]) => `${n} ${k}`).join("\n") + "\n"
    writeFileSync(baseFile, body)
    console.log(`baza yangilandi: ${[...cur.values()].reduce((a, b) => a + b, 0)} xato, ${cur.size} (fayl, kod)`)
    process.exit(0)
}
const base = new Map()
if (existsSync(baseFile)) {
    for (const l of readFileSync(baseFile, "utf8").split("\n")) {
        const m = /^(\d+) (.+)$/.exec(l.trim())
        if (m) base.set(m[2], Number(m[1]))
    }
}
let fresh = 0
for (const [k, n] of [...cur].sort()) {
    const extra = n - (base.get(k) || 0)
    if (extra > 0) { fresh += extra; console.log(`YANGI ${k} +${extra}`) }
}
const total = [...cur.values()].reduce((a, b) => a + b, 0)
const old = [...base.values()].reduce((a, b) => a + b, 0)
console.log(`tsc: jami ${total}, baza ${old}, yangi ${fresh}`)
process.exit(fresh ? 1 : 0)
