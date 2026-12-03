import { describe, expect, it } from "vitest"
import { FRAC_FRESH, FracState, fracDigit, fracIncomplete, overScale, parseFractionAmount, sepKey } from "../fraction-input"

// Klaviatura simulyatsiyasi: FormNumberInput (decimalScale>0) ning keydown qoidasi. RNF ortiqcha kasr xonasini
// (scale+1 gacha, kamida 3) qabul qiladi; "1.500" kabi qiymat saqlashda `overScale` bilan bloklanadi.
function type(seq: string, scale = 2): { value: string; error: boolean } {
    let text = ""
    let st: FracState = FRAC_FRESH
    let error = false
    const maxFrac = Math.max(scale + 1, 3)
    for (const ch of seq) {
        if (ch === "," || ch === ".") {
            const r = sepKey(st, text, ch)
            st = r.st
            if (r.action === "reject") { error = true; continue }
            text = r.text
        } else if (/\d/.test(ch)) {
            const dot = text.indexOf(".")
            if (dot >= 0 && text.length - dot - 1 >= maxFrac) continue // RNF qabul qilmaydi
            text += ch
            const d = fracDigit(st)
            st = d.st
        }
        // probel: RNF e'tiborsiz qoldiradi
    }
    if (fracIncomplete(st)) error = true
    if (overScale(text, scale)) error = true
    return { value: text, error }
}

const OK = (v: string) => ({ value: v, error: false })

describe("kiritish jadvali (scale 2): har kiritish -> natija yoki xato", () => {
    const table: [string, { value: string; error: boolean } | "error"][] = [
        ["1500000", OK("1500000")],
        ["1,500,000", OK("1500000")],
        ["1.500.000", OK("1500000")],
        ["1 500 000", OK("1500000")],
        ["1 500 000,50", OK("1500000.50")],
        ["1 500 000.5", OK("1500000.5")],
        ["1,500,000.50", OK("1500000.50")],
        ["1.500.000,50", OK("1500000.50")],
        ["1500,5", OK("1500.5")],
        ["1500.5", OK("1500.5")],
        ["1500,50", OK("1500.50")],
        ["0,07", OK("0.07")],
        ["0.5", OK("0.5")],
        [",5", OK("0.5")],
        ["15,500,000", OK("15500000")],
        ["1,500", "error"],
        ["1.500", "error"],
        ["15,500", "error"],
        ["0,500", "error"],
        ["1500,123", "error"],
        ["1,500,", "error"],
        ["1,50,000", "error"],
        ["1,5000", "error"],
        ["1500,5,5", "error"],
        ["1,500,000,50", "error"],
        ["12345,500,000", "error"],
    ]
    for (const [inp, exp] of table) {
        it(`${JSON.stringify(inp)} -> ${exp === "error" ? "xato" : exp.value}`, () => {
            const r = type(inp)
            if (exp === "error") expect(r.error).toBe(true)
            else expect(r).toEqual(exp)
        })
    }
    it("eski xulq: '1,500,000' 1.50 bo'lmaydi", () => {
        expect(type("1,500,000").value).not.toBe("1.50")
    })
})

describe("joylash (paste) = klaviatura bilan bir xil natija", () => {
    const cases = ["1,500,000", "1.500.000", "1 500 000,50", "1500,5", "1,500,000.50", "1.500.000,50", "0,07", "1500", "15,500,000"]
    for (const c of cases) {
        it(c, () => {
            const p = parseFractionAmount(c, 2)
            const k = type(c)
            expect(p.ok).toBe(true)
            expect(k.error).toBe(false)
            if (p.ok) expect(p.value).toBe(k.value)
        })
    }
    it("xatolar", () => {
        for (const c of ["1,500", "1.500", "15,500", "1500,123", "1,50,000", "1,500,000,50", "abc", "1,500,", ""]) {
            expect(parseFractionAmount(c, 2).ok, c).toBe(false)
        }
        expect(parseFractionAmount("1,500", 2)).toEqual({ ok: false, reason: "ambiguous" })
        expect(parseFractionAmount("1500,123", 2)).toEqual({ ok: false, reason: "ambiguous" })
        expect(parseFractionAmount("1500,12345", 2)).toEqual({ ok: false, reason: "scale" })
    })
})

describe("scale 1 (km/soat maydonlari)", () => {
    it("1500,5 -> 1500.5; 1500,55 -> xato; 1,500 -> xato", () => {
        expect(type("1500,5", 1)).toEqual(OK("1500.5"))
        expect(type("1500,55", 1).error).toBe(true)
        expect(type("1,500", 1).error).toBe(true)
        expect(type("1,500,000", 1)).toEqual(OK("1500000"))
    })
})

describe("overScale", () => {
    it("kasr xonasi scale dan oshsa", () => {
        expect(overScale("1.500", 2)).toBe(true)
        expect(overScale("1500.50", 2)).toBe(false)
        expect(overScale("1500.", 2)).toBe(false)
        expect(overScale("", 2)).toBe(false)
        expect(overScale(null, 2)).toBe(false)
        expect(overScale(1500.5, 2)).toBe(false)
    })
})
