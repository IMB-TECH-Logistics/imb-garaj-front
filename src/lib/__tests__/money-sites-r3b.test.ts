import { describe, expect, it } from "vitest"
import { addMoney, mulMoney, subMoney, sumMoney, sumMoneyBy } from "../money-math"

// R3b: o'tkazilgan formulalar. Eski formula vs yangi:
// float xatosiz qiymatlarda teng; xatoli qiymatlarda yangisi aniq.
const num = (v: unknown) => Number(v ?? 0) || 0

describe("R3b: float xatosiz qiymatlarda eski bilan bir xil", () => {
    const rows = [{ a: "1500000" }, { a: "2500000.5" }, { a: null }, { a: "abc" }, { a: -300 }]
    it("sumMoneyBy(num) == reduce(a + num)  (investors, qarzlar, pul-oqimi, rent-card, suppliers, distribution)", () => {
        expect(sumMoneyBy(rows, (r) => num(r.a))).toBe(rows.reduce((s, r) => s + num(r.a), 0))
        expect(sumMoneyBy([], (r: { a: number }) => r.a)).toBe(0)
    })
    it("chart / spend-tab / truck-trips jami", () => {
        const d = [{ t: 100, x: 40, f: 60 }, { t: 250.5, x: 100, f: 150.5 }]
        expect(sumMoneyBy(d, (i) => i.t)).toBe(d.reduce((s, i) => s + i.t, 0))
        expect(addMoney(350, 120)).toBe(350 + 120)
    })
    it("manager-reys km/yoqilg'i (Number(v) yig'indisi)", () => {
        const known = [120, 80.5, 0]
        expect(sumMoney(known)).toBe(known.reduce((s, v) => s + Number(v), 0))
    })
    it("balans other / finance foyda / close-request / kassa modals due", () => {
        expect(subMoney(subMoney(1000, 300), 200)).toBe(1000 - 300 - 200)
        expect(subMoney("5000000", "1200000")).toBe(Number("5000000") - Number("1200000"))
        const spent = sumMoneyBy([{ amount: -50 }, { amount: 70 }], (e) => Math.abs(e.amount))
        expect(subMoney(1000, subMoney(spent, 100))).toBe(1000 - (120 - 100))
    })
    it("distribution-card pool / ulush", () => {
        expect(mulMoney(1000000, 40) / 100).toBe((1000000 * 40) / 100)
        expect(subMoney(100, 25)).toBe(100 - 25)
    })
    it("NaN/Infinity eski xulqni saqlaydi", () => {
        expect(Number.isNaN(subMoney("abc", 1))).toBe(true)
        expect(Number.isNaN(subMoney(undefined, 1))).toBe(true)
    })
})

describe("R3b: float xatoli qiymatlarda yangisi aniq", () => {
    it("jami (grafik tushum)", () => {
        const d = [{ t: 0.1 }, { t: 0.2 }]
        expect(d.reduce((s, i) => s + i.t, 0)).not.toBe(0.3)
        expect(sumMoneyBy(d, (i) => i.t)).toBe(0.3)
    })
    it("foyda = tushum - xarajat (finance/cols)", () => {
        expect(0.3 - 0.1).not.toBe(0.2)
        expect(subMoney(0.3, 0.1)).toBe(0.2)
        expect(subMoney(subMoney(1.1, 1), 0)).toBe(0.1)
    })
    it("qarzlar aging sum", () => {
        expect(addMoney(sumMoney([0.1, 0.2]), 0)).toBe(0.3)
    })
    it("pool = base * pct / 100", () => {
        expect(1.15 * 100).not.toBe(115)
        expect(mulMoney(1.15, 100)).toBe(115)
        expect(mulMoney(0.07, 100) / 100).toBe(0.07)
    })
    it("bank_fees + dividend_fee", () => {
        expect(addMoney(0.1, 0.2)).toBe(0.3)
    })
})
