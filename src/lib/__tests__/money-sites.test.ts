import { describe, expect, it } from "vitest"
import { formatGrouped } from "../number-format"
import { mulMoney, subMoney, sumMoney } from "../money-math"

// O'tkazilgan joylarning eski formulasi bilan yangisi: ekrandagi matn (formatGrouped) bir xil.
const show = (v: number) => formatGrouped(v, { decimals: 2 })

describe("o'tkazilgan joylar: ekran matni float xatosiz qiymatlarda bir xil", () => {
    const balances = ["1500000", "2500000.50", "-300000", null, "0", "999999999.99"]
    it("kassa/index driversTotal", () => {
        const oldV = balances.reduce<number>((s, b) => s + Number(b || 0), 0)
        expect(show(sumMoney(balances.map((b) => b || 0)))).toBe(show(oldV))
    })
    it("kassa/report totalRow (String)", () => {
        const rows = [{ income: "1000000" }, { income: "2500000.5" }, { income: "0" }]
        expect(String(sumMoney(rows.map((r) => r.income)))).toBe(String(rows.reduce((s, r) => s + Number(r.income), 0)))
    })
    it("kassa-close-section net", () => {
        const [due, a, b, c, d] = [5000000, 1200000, 300000, 0, 50000]
        expect(subMoney(subMoney(subMoney(subMoney(due, a), b), c), d)).toBe(due - a - b - c - d)
    })
    it("sale-modal total/debt", () => {
        const lines = [{ quantity: 3, price: "150000" }, { quantity: 2, price: "75000.5" }]
        const oldTotal = lines.reduce((s, l) => s + (Number(l.quantity) || 0) * (Number(l.price) || 0), 0)
        const total = sumMoney(lines.map((l) => mulMoney(Number(l.quantity) || 0, Number(l.price) || 0)))
        expect(total).toBe(oldTotal)
        expect(Math.max(subMoney(total, 100000), 0)).toBe(Math.max(oldTotal - 100000, 0))
    })
})

describe("o'tkazilgan joylar: float xatosi bor holatlar tuzaldi", () => {
    it("sale-modal: 3 * 0.1", () => {
        const lines = [{ quantity: 3, price: "0.1" }]
        const oldTotal = lines.reduce((s, l) => s + l.quantity * Number(l.price), 0)
        expect(oldTotal).not.toBe(0.3)
        expect(sumMoney(lines.map((l) => mulMoney(l.quantity, l.price)))).toBe(0.3)
    })
    it("kassa-close-section net: 0.3 - 0.1 - 0.1", () => {
        expect(0.3 - 0.1 - 0.1).not.toBe(0.1)
        expect(subMoney(subMoney(0.3, 0.1), 0.1)).toBe(0.1)
    })
    it("kassa/report: income '0.1' + '0.2' matni", () => {
        expect(String(sumMoney(["0.1", "0.2"]))).toBe("0.3")
    })
})
