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

describe("G-104 x G-105: yashirin summa o'rniga imzo yuboriladi", () => {
    it("amount null + amount_token -> faqat token", () => {
        expect(payBody({ amount: null, amount_token: "5.abc" }, null)).toEqual({ amount_token: "5.abc" })
        expect(payBody({ amount: null, amount_token: "5.abc" }, "2026-12-07")).toEqual({ amount_token: "5.abc", date: "2026-12-07" })
    })
    it("summa ko'rinsa token yuborilmaydi", () => {
        expect(payBody({ amount: "10.00", amount_token: "5.abc" }, null)).toEqual({ amount: "10.00" })
    })
})
