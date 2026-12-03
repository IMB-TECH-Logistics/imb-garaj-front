import { describe, expect, it } from "vitest"
import { MINUS, formatGrouped, formatMoneyIntRu, formatUsdCents, formatUsdInt, groupDigits, roundMoney } from "../number-format"

// Eski nusxalar (D1 dan oldin) — faqat minus belgisi "−" (U+2212) edi.
const OLD_MINUS = "−"
const oldUsdCents = (v: number) => {
    const cents = roundMoney(v * 100)
    const abs = Math.abs(cents)
    const whole = groupDigits(Math.floor(abs / 100).toString())
    const frac = abs % 100
    return `${cents < 0 ? OLD_MINUS : ""}$ ${whole}${frac ? `,${String(frac).padStart(2, "0")}` : ""}`
}
const oldUsdInt = (v: number) => `$${formatMoneyIntRu(v)}`
const vals = [0, 1, 12.5, 1234.5, 1234.56, 99999.999, 0.004, 1e6, -1, -12.5, -1234.56, -0.004, -2.5, -1e6]
const norm = (s: string) => s.split(OLD_MINUS).join("-")

describe("D1 pul formatlari: eski vs yangi (faqat minus farqi)", () => {
    it("MINUS oddiy chiziqcha", () => expect(MINUS).toBe("-"))
    it.each(vals)("usd tiyinli %s", (v) => {
        expect(formatUsdCents(v)).toBe(norm(oldUsdCents(v)))
        if (v >= 0) expect(formatUsdCents(v)).toBe(oldUsdCents(v))
    })
    it.each(vals)("usd butun %s", (v) => expect(formatUsdInt(v)).toBe(oldUsdInt(v)))
    it.each(vals)("kassa money %s", (v) => {
        const old = formatGrouped(v, { minus: OLD_MINUS })
        expect(formatGrouped(v)).toBe(norm(old))
        if (v >= 0) expect(formatGrouped(v)).toBe(old)
    })
    it.each(vals)("kassa-close money (signOn raw) %s", (v) => {
        const old = formatGrouped(v, { minus: OLD_MINUS, signOn: "raw" })
        expect(formatGrouped(v, { signOn: "raw" })).toBe(norm(old))
    })
})
