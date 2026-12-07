// @vitest-environment jsdom
import { describe, expect, it } from "vitest"
import { isAmountChanged, payBody } from "../modal-utils"

describe("G-32: to'lashda kassir ko'rgan summa yuboriladi", () => {
    it("summa har doim yuboriladi, sana bo'lsa qo'shiladi", () => {
        expect(payBody({ amount: "100000.00" }, null)).toEqual({ amount: "100000.00" })
        expect(payBody({ amount: "100000.00" }, "2026-12-07")).toEqual({ amount: "100000.00", date: "2026-12-07" })
    })

    it("server 'Summa o'zgargan' (amount maydoni) xatosini taniydi", () => {
        expect(isAmountChanged({ response: { data: { amount: "Summa o'zgargan, yangilang" } } })).toBe(true)
        expect(isAmountChanged({ response: { data: { amount: ["Summa o'zgargan, yangilang"] } } })).toBe(true)
        expect(isAmountChanged({ response: { data: { detail: "boshqa xato" } } })).toBe(false)
        expect(isAmountChanged(undefined)).toBe(false)
    })
})

describe("G-42: yashirin (null) summa to'lov tanasiga yuborilmaydi", () => {
    it("amount null bo'lsa 'amount' kaliti yo'q", () => {
        expect(payBody({ amount: null }, null)).toEqual({})
        expect(payBody({ amount: null }, "2026-12-07")).toEqual({ date: "2026-12-07" })
    })
})
