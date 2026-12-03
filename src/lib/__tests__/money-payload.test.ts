import { describe, expect, it } from "vitest"
import { moneyPayload } from "../money-payload"

// Eski yuborish: JSON.stringify(Number(x)); yangi: JSON.stringify(moneyPayload(x)) (matn qo'shtirnoqsiz).
const oldText = (x: unknown) => JSON.stringify(Number(x))
const newText = (x: unknown) => String(moneyPayload(x))

describe("moneyPayload (CLEAN-41): float xatosiz qiymatlarda eski Number() bilan bir xil son", () => {
    const safe = [
        "0", "1", "1500", "1500000", "999999999", "1000000000", "1500.5", "0.5", "0.1", "0.2", "0.3", "1234.56", "100.25",
        "12.5", "0.01", "007", "007.50", "1500.50", "1500.0", "00", "-0", "-5", "-1500.25", "+5", ".5", "5.", "1e3", "1E+3", "2.5e-3",
        "", "  ", "1 500 000", "1500\u00a0000", "123456789012345", 1500, 0.1, 1500.55, -3.5, 0, -0,
    ]
    it.each(safe)("%s", (x) => {
        // JSON.stringify(Number("")) = "0"; "1 500 000" Number() NaN edi -> null; yangi: probel olib tashlanadi (FormNumberInput hech qachon probel bermaydi)
        const s = typeof x === "string" ? x.replace(/[\s\u00a0]/g, "") : x
        expect(newText(x)).toBe(oldText(s))
    })

    it("ilmiy yozuvdagi son: matn boshqa, qiymat teng", () => {
        for (const n of [1e21, 1e-7, 1.5e10]) expect(Number(moneyPayload(n))).toBe(n)
    })

    it("backend ikkala ko'rinishni bir xil o'qiydi: '1500000' va 1500000 -> 1500000", () => {
        expect(Number(moneyPayload("1500000"))).toBe(1500000)
        expect(Number(moneyPayload(1500000))).toBe(1500000)
        expect(moneyPayload("1500000")).toBe("1500000")
    })

    it("float xatosi bo'lgan holatda aniq matn saqlanadi", () => {
        expect(moneyPayload("1234567890123456789")).toBe("1234567890123456789")
        expect(oldText("1234567890123456789")).toBe("1234567890123456800") // eski: aniqlik yo'qoladi
        expect(moneyPayload("0.1234567890123456789")).toBe("0.1234567890123456789")
        expect(oldText("9007199254740993")).toBe("9007199254740992")
        expect(moneyPayload("9007199254740993")).toBe("9007199254740993")
        expect(moneyPayload("1500000.123456789012")).toBe("1500000.123456789012")
    })

    it("yaroqsiz kirishda eski Number() xulqi", () => {
        expect(moneyPayload("abc")).toBeNaN()
        expect(moneyPayload(undefined)).toBeNaN()
        expect(moneyPayload(null)).toBe(0)
        expect(moneyPayload(Infinity)).toBe(Infinity)
        expect(moneyPayload("1e999")).toBe(Infinity)
    })
})
