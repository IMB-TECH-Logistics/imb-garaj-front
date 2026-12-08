import { describe, expect, it } from "vitest"
import { isCashExpense, isCashlessExpense, isTransferFuel, sumOf } from "../t-account-utils"
import { FinanceRow } from "../types"

const row = (over: Partial<FinanceRow>) => ({ id: 1, amount: 100, payment_type_name: "", category_code: "other", ...over }) as FinanceRow

describe("G-58: naqd / naqdsiz xarajat", () => {
    const naqd = row({ id: 1, amount: 100, payment_type_method: 1, payment_type_name: "Naqd" })
    const plastik = row({ id: 2, amount: 200, payment_type_method: 2, payment_type_name: "Plastik" })
    const kassa = row({ id: 3, amount: 300, payment_type_method: 3, payment_type_name: "Kassa" })
    const transferFuel = row({ id: 4, amount: 400, payment_type_method: 3, payment_type_name: "Pul o'tkazish", category_code: "fuel" })
    const salary = row({ id: 5, amount: 500, payment_type_method: 1, category_code: "salary" })
    const all = [naqd, plastik, kassa, transferFuel, salary]

    it("Naqd xarajat faqat Naqd usulini sanaydi", () => {
        expect(all.filter(isCashExpense)).toEqual([naqd])
    })
    it("Naqdsiz xarajat Kassa va Plastikni sanaydi, o'tkazishli yoqilg'i va oylik kirmaydi", () => {
        expect(all.filter(isCashlessExpense)).toEqual([plastik, kassa])
    })
    it("pul o'tkazishli yoqilg'i ikki marta sanalmaydi", () => {
        expect(sumOf(all.filter(isTransferFuel))).toBe(400)
        expect(all.filter(isCashExpense).includes(transferFuel) || all.filter(isCashlessExpense).includes(transferFuel)).toBe(false)
    })
    it("usul kelmasa avvalgidek naqd hisoblanadi", () => {
        const old = row({ id: 6 })
        expect(isCashExpense(old)).toBe(true)
        expect(isCashlessExpense(old)).toBe(false)
    })
})
