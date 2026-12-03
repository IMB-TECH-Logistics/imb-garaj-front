import { describe, expect, it } from "vitest"
import { isWithinMoneyLimit } from "../money-limit"
import { addMoney, mulMoney, subMoney, sumMoney, sumMoneyBy } from "../money-math"

describe("float xatosi isboti (eski usul noto'g'ri, yangisi aniq)", () => {
    it("0.1 + 0.2", () => {
        expect(0.1 + 0.2).not.toBe(0.3)
        expect(addMoney(0.1, 0.2)).toBe(0.3)
        expect(addMoney("0.1", "0.2")).toBe(0.3)
    })
    it("0.3 - 0.1 va 1.1 - 1", () => {
        expect(0.3 - 0.1).not.toBe(0.2)
        expect(subMoney(0.3, 0.1)).toBe(0.2)
        expect(1.1 - 1).not.toBe(0.1)
        expect(subMoney("1.1", 1)).toBe(0.1)
    })
    it("yig'indida yig'iladigan xato", () => {
        const xs = Array.from({ length: 10 }, () => "0.1")
        expect(xs.reduce((s, v) => s + Number(v), 0)).not.toBe(1)
        expect(sumMoney(xs)).toBe(1)
        expect(String(sumMoney(["0.1", "0.2"]))).toBe("0.3")
        expect(String(["0.1", "0.2"].reduce((s, v) => s + Number(v), 0))).toBe("0.30000000000000004")
    })
    it("kassa balans: 3 ta qoldiq", () => {
        const bal = ["1234567.35", "0.1", "0.2"]
        expect(bal.reduce((s, v) => s + Number(v), 0)).not.toBe(1234567.65)
        expect(sumMoney(bal)).toBe(1234567.65)
    })
    it("katta summa", () => {
        expect(addMoney("999999999999.99", "0.01")).toBe(1000000000000)
    })
    it("ko'paytirish 0.1 * 3 va 1.15 * 100", () => {
        expect(0.1 * 3).not.toBe(0.3)
        expect(mulMoney(0.1, 3)).toBe(0.3)
        expect(1.15 * 100).not.toBe(115)
        expect(mulMoney("1.15", 100)).toBe(115)
    })
})

describe("float xatosi bo'lmagan qiymatlarda eski natija bilan bir xil", () => {
    const pairs: [unknown, unknown][] = [
        [0, 0], [1, 2], [1500000, 250000], [-5, 3], [100.5, 0.5], [1e9, 1], [0.5, 0.25], [123456789, 987654321],
        ["1500000", "2500"], ["12.5", 7.5], [null, 5], ["", 3], [" 42 ", 1],
    ]
    it("add/sub", () => {
        for (const [a, b] of pairs) {
            expect(addMoney(a, b)).toBe(Number(a) + Number(b))
            expect(subMoney(a, b)).toBe(Number(a) - Number(b))
        }
    })
    it("mul", () => {
        for (const [a, b] of pairs) expect(mulMoney(a, b)).toBe(Number(a) * Number(b))
    })
    it("sum", () => {
        const xs = ["1000", 2500, "300.5", null, "", -100]
        expect(sumMoney(xs)).toBe(xs.reduce<number>((s, v) => s + Number(v), 0))
        expect(sumMoney([])).toBe(0)
    })
    it("matn ko'rinishi (String) o'zgarmaydi", () => {
        expect(String(sumMoney(["1500000", "2500000"]))).toBe("4000000")
        expect(String(subMoney("10", "10"))).toBe("0")
    })
})

describe("chet holatlar", () => {
    it("NaN / undefined / bema'ni matn eski xulq: NaN", () => {
        expect(addMoney(undefined, 1)).toBeNaN()
        expect(addMoney("abc", 1)).toBeNaN()
        expect(sumMoney([1, "x", 2])).toBeNaN()
        expect(subMoney(Infinity, 1)).toBe(Infinity)
    })
    it("ilmiy yozuv", () => {
        expect(addMoney("1e3", "1E+3")).toBe(2000)
        expect(addMoney(1e21, 1)).toBe(1e21 + 1)
        expect(addMoney(1e-7, 2e-7)).toBe(3e-7)
    })
    it("nol belgisi: -0 chiqmaydi", () => {
        expect(Object.is(subMoney(5, 5), 0)).toBe(true)
    })
    it("sumMoneyBy", () => {
        expect(sumMoneyBy([{ a: "0.1" }, { a: "0.2" }], (x) => x.a)).toBe(0.3)
    })
})

describe("isWithinMoneyLimit", () => {
    it("eski natijalar saqlanadi", () => {
        expect(isWithinMoneyLimit("")).toBe(true)
        expect(isWithinMoneyLimit(undefined)).toBe(true)
        expect(isWithinMoneyLimit("1 000 000 000")).toBe(true)
        expect(isWithinMoneyLimit("1 000 000 001")).toBe(false)
        expect(isWithinMoneyLimit("abc")).toBe(false)
        expect(isWithinMoneyLimit(5)).toBe(true)
        expect(isWithinMoneyLimit(-5)).toBe(true)
        expect(isWithinMoneyLimit("Infinity")).toBe(false)
    })
    it("float yaxlitlashda o'tib ketadigan qiymat endi rad etiladi", () => {
        expect(Number("1000000000.0000000001") <= 1_000_000_000).toBe(true)
        expect(isWithinMoneyLimit("1000000000.0000000001")).toBe(false)
        expect(isWithinMoneyLimit("1000000000.00")).toBe(true)
    })
})

describe("katta summalar float yig'indisi", () => {
    it("100000 ta 0.01 qo'shilsa", () => {
        const xs = Array.from({ length: 100000 }, () => "0.01")
        expect(xs.reduce((s, v) => s + Number(v), 0)).not.toBe(1000)
        expect(sumMoney(xs)).toBe(1000)
    })
})
