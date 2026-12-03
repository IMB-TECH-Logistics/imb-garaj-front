import { describe, expect, it } from "vitest"
import { parseWholeAmount } from "../amount-input"
import { COMMA_FRESH, CommaState, commaIncomplete, commaKey, digitKey, hasFraction } from "../whole-input"

// Klaviatura simulyatsiyasi: FormNumberInput ning vergul qoidasi (G1). Vergul qabul qilinsa raqamlar
// birlashadi (minglik), rad etilsa "." yoziladi va keyingi raqam kasr bo'lib rad etiladi.
function type(seq: string): { value: string; error: boolean } {
    let value = ""
    let st: CommaState = COMMA_FRESH
    let error = false
    for (const ch of seq) {
        if (ch === ",") {
            const r = value.includes(".") ? null : commaKey(st, value.replace(/\D/g, ""))
            if (r?.accept) { st = r.next; continue }
            error = true
            if (!value.includes(".")) value += "."
        } else if (/\d/.test(ch)) {
            const next = value + ch
            if (hasFraction(next)) { error = true; continue }
            value = next
            st = digitKey(st)
        } else if (ch === ".") {
            if (!value.includes(".")) value += "."
        }
    }
    if (commaIncomplete(st)) error = true
    return { value, error }
}

describe("hasFraction", () => {
    it("kasr noldan farqli bo'lsa", () => {
        expect(hasFraction("1500000.5")).toBe(true)
        expect(hasFraction("0.07")).toBe(true)
        expect(hasFraction(".5")).toBe(true)
        expect(hasFraction("1500000")).toBe(false)
        expect(hasFraction("1500000.")).toBe(false)
        expect(hasFraction("1500000.00")).toBe(false)
    })
})

describe("klaviatura: kasr raqamlarni birlashtirmaydi", () => {
    it("nuqta", () => {
        expect(type("1500000.5")).toEqual({ value: "1500000.", error: true })
        expect(type("1234567.89")).toEqual({ value: "1234567.", error: true })
        expect(type("0.07").error).toBe(true)
        expect(type("0.07").value).toBe("0.0")
    })
    it("vergul kasr sifatida", () => {
        expect(type("1500000,5")).toEqual({ value: "1500000.", error: true })
        expect(type("0,07").error).toBe(true)
        expect(type("1,5").error).toBe(true)
        expect(type("1,50").error).toBe(true)
    })
    it("minglik ajratgich", () => {
        expect(type("1,500,000")).toEqual({ value: "1500000", error: false })
        expect(type("12,345,678")).toEqual({ value: "12345678", error: false })
        expect(type("1,500")).toEqual({ value: "1500", error: false })
        expect(type("1500000")).toEqual({ value: "1500000", error: false })
    })
    it("hech qachon 10 barobar emas", () => {
        for (const s of ["1500000.5", "1500000,5", "0.07", "0,07", "1234567.89"]) {
            const v = Number(type(s).value || "0")
            expect(v).toBeLessThanOrEqual(Number(s.replace(",", ".")) + 1)
        }
    })
})

describe("joylash (paste)", () => {
    it("minglik ajratgichlar butun summa", () => {
        for (const s of ["1,500,000", "1.500.000", "1 500 000", "1 500,00"]) {
            const r = parseWholeAmount(s)
            expect(r.ok && r.digits).toBe(s === "1 500,00" ? "1500" : "1500000")
        }
    })
    it("kasr rad etiladi", () => {
        for (const s of ["1500000.5", "0.07", "1234567.89", "1500000,5"]) {
            expect(parseWholeAmount(s)).toEqual({ ok: false, reason: "fraction" })
        }
    })
})
