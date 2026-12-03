import { describe, expect, it } from "vitest"
import { formatGrouped, formatIntUz, roundMoney, roundTo } from "../number-format"
import { lineAmountCents } from "@/pages/home/ombor/utils"

// G-78 = 1: 0,5 hamma joyda moduli bo'yicha yuqoriga (backend ROUND_HALF_UP).
// Eski = Math.round (signed); yangi = roundMoney. Faqat manfiy yarimda farq bo'lishi kerak.
const oldRound = (v: number) => Math.round(v)
const CASES: Array<[number, number]> = [
    // [qiymat, yangi kutilgan (butun)]
    [2.5, 3],
    [-2.5, -3],
    [1000.5, 1001],
    [-0.5, -1],
    [0.005, 0],
    [1234, 1234],
    [-1234, -1234],
    [1.4, 1],
    [-1.4, -1],
    [1.6, 2],
    [-1.6, -2],
    [0, 0],
]

describe("roundMoney (G-78)", () => {
    it.each(CASES)("%s -> %s", (v, want) => {
        expect(roundMoney(v)).toBe(want)
    })
    it("musbat va yarim bo'lmagan qiymatlarda eski Math.round bilan bir xil", () => {
        for (const v of [2.5, 1000.5, 0.005, 0.4, 1.6, 7, 1234567.49, 99.99, -1.4, -1.6, -7, -1234567.49]) {
            expect(roundMoney(v)).toBe(oldRound(v))
        }
    })
    it("faqat manfiy yarimda farq: eski -2, yangi -3", () => {
        expect(oldRound(-2.5)).toBe(-2)
        expect(roundMoney(-2.5)).toBe(-3)
        expect(oldRound(-0.5)).toBe(-0)
        expect(roundMoney(-0.5)).toBe(-1)
        expect(oldRound(-1000.5)).toBe(-1000)
        expect(roundMoney(-1000.5)).toBe(-1001)
    })
    it("2 xona", () => {
        expect(roundMoney(0.005, 2)).toBe(0.01)
        expect(roundMoney(-0.005, 2)).toBe(-0.01)
        expect(roundMoney(1.5, 2)).toBe(1.5)
        expect(roundMoney(-0.0004, 2)).toBe(0)
    })
    it("roundTo(v,3) manfiy yarimda moduli bo'yicha", () => {
        expect(roundTo(0.0005, 3)).toBe(0.001)
        expect(roundTo(-0.0005, 3)).toBe(-0.001)
        expect(roundTo(1.2345, 3)).toBe(roundTo(1.2345, 3))
    })
})

describe("formatGrouped standart (G-78)", () => {
    it.each([
        [2.5, "3"],
        [-2.5, "-3"],
        [1000.5, "1 001"],
        [-1000.5, "-1 001"],
        [-0.5, "-1"],
        [0.005, "0"],
        [-0.4, "0"],
        [1234567, "1 234 567"],
        [-1234567, "-1 234 567"],
        [1234.4, "1 234"],
    ])("%s -> %s", (v, want) => {
        expect(formatGrouped(v)).toBe(want)
    })
    it("signOn raw va minus belgisi", () => {
        expect(formatGrouped(-0.4, { signOn: "raw" })).toBe("-0")
        expect(formatGrouped(-1000.5, { minus: "−" })).toBe("−1 001")
    })
    it("2 xona", () => {
        expect(formatGrouped(1000.005, { decimals: 2 })).toBe("1 000.01")
        expect(formatGrouped(-2.5, { decimals: 2 })).toBe("-2.5")
        expect(formatGrouped(-0.005, { decimals: 2 })).toBe("-0.01")
        expect(formatGrouped(-0.004, { decimals: 2 })).toBe("0")
        expect(formatGrouped(-0.004, { decimals: 2, signOn: "raw" })).toBe("-0")
    })
    it("musbat/yarim bo'lmagan qiymatlarda signed bilan bir xil", () => {
        for (const v of [0, 1, 2.4, 1000.5, 0.005, 999999.49, -7, -1234.4, -1234.6]) {
            expect(formatGrouped(v)).toBe(formatGrouped(v, { roundOrder: "signed" }))
        }
    })
})

describe("formatIntUz (G-78)", () => {
    it("manfiy yarim moduli bo'yicha, -0 xulqi saqlangan", () => {
        const nb = (s: string) => s.replace(/[\u00a0\u202f]/g, " ")
        expect(nb(formatIntUz(2.5))).toBe("3")
        expect(nb(formatIntUz(-2.5))).toBe("-3")
        expect(nb(formatIntUz(1000.5))).toBe("1 001")
        expect(nb(formatIntUz(-1000.5))).toBe("-1 001")
        expect(formatIntUz(-0.4)).toBe(new Intl.NumberFormat("uz-UZ").format(-0))
        expect(formatIntUz(-0.5)).toBe(new Intl.NumberFormat("uz-UZ").format(-1))
    })
})

describe("ombor lineAmountCents (HALF_UP)", () => {
    it("tiyin tie yuqoriga (eski HALF_EVEN: 0.125 -> 0.12)", () => {
        // 0.5 * 0.25 = 0.125 -> 0.13 (HALF_UP), 0.12 emas
        expect(lineAmountCents("0.5", "0.25")).toBe(13n)
        expect(lineAmountCents("-0.5", "0.25")).toBe(-13n)
        expect(lineAmountCents("2", "3")).toBe(600n)
    })
})

import { formatIntRu, formatMoneyIntRu } from "../number-format"
describe("formatMoneyIntRu (USD, G-78)", () => {
    it("eski formatIntRu bilan faqat manfiy yarimda farq", () => {
        for (const v of [0, 1, 2.4, 2.5, 1000.5, 1234567.49, -7, -2.4, -1234.6]) {
            expect(formatMoneyIntRu(v)).toBe(formatIntRu(v))
        }
        expect(formatIntRu(-2.5)).toBe("-2")
        expect(formatMoneyIntRu(-2.5)).toBe("-3")
        expect(formatMoneyIntRu(-1000.5)).toBe("-1 001")
        expect(formatMoneyIntRu(1000.5)).toBe("1 001")
        expect(roundMoney(-0.5)).toBe(-1)
    })
})
