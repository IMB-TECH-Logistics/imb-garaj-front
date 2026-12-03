import { describe, expect, it } from "vitest"
import { formatCompact, formatGrouped, formatIntRu, formatIntUz, groupDigits, MK_TIERS, roundTo } from "../number-format"

describe("groupDigits", () => {
    it("mingliklarni probel bilan ajratadi", () => {
        expect(groupDigits("1234567")).toBe("1 234 567")
        expect(groupDigits("999")).toBe("999")
        expect(groupDigits("-1234")).toBe("-1 234")
    })
})

describe("formatGrouped", () => {
    it("butun yaxlitlash va minus", () => {
        expect(formatGrouped(1234567.5)).toBe("1 234 568")
        expect(formatGrouped(-1234)).toBe("-1 234")
        expect(formatGrouped(-0.4)).toBe("0")
        expect(formatGrouped(0)).toBe("0")
    })
    it("U+2212 minus va xom ishora", () => {
        expect(formatGrouped(-5, { minus: "−" })).toBe("−5")
        expect(formatGrouped(-0.4, { minus: "−", signOn: "raw" })).toBe("−0")
    })
    it("kasr: to'ldirish va nollarni tashlash", () => {
        expect(formatGrouped(1.5, { decimals: 2, pad: true })).toBe("1.50")
        expect(formatGrouped(1.5, { decimals: 2 })).toBe("1.5")
        expect(formatGrouped(1000.005, { decimals: 2 })).toBe("1 000.01")
    })
    it("roundOrder abs: yarimlik moduli bo'yicha", () => {
        expect(formatGrouped(-2.5, { roundOrder: "abs" })).toBe("-3")
        expect(formatGrouped(-2.5)).toBe("-3") // G-78: standart endi abs (backend HALF_UP)
        expect(formatGrouped(-2.5, { roundOrder: "signed" })).toBe("-2") // eski rejim qoldi
    })
    it("NaN/Infinity", () => {
        expect(formatGrouped(NaN, { nonFinite: "zero" })).toBe("0")
        expect(formatGrouped(Infinity, { nonFinite: "zero" })).toBe("0")
        expect(formatGrouped(NaN)).toBe("NaN")
    })
})

describe("roundTo", () => {
    it("kasr xonalarigacha yaxlitlaydi", () => {
        expect(roundTo(1.23456, 3)).toBe(1.235)
        expect(roundTo(2, 3)).toBe(2)
    })
})

describe("formatIntUz / formatIntRu", () => {
    it("o'zbek va rus mingliklar", () => {
        expect(formatIntUz(1234567).replace(/\s/g, " ")).toBe("1 234 567")
        expect(formatIntRu(1234567.4)).toBe("1 234 567")
    })
})

describe("formatCompact", () => {
    it("M/K qisqartma", () => {
        expect(formatCompact(2_500_000, { abs: true, fallback: "string", tiers: MK_TIERS })).toMatch(/2[.,]5/)
        expect(formatCompact(5, { abs: true, fallback: "string", tiers: MK_TIERS })).toBe("5")
    })
})
