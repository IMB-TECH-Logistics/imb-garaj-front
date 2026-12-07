import { describe, expect, it } from "vitest"
import { needsNameCheck, normalizeName, sameNameOthers } from "../dublikat"

// G-91 (GARAJ-03-BIZ-28): bir xil nom — tasdiq so'raladi; STIR berilsa nom tekshirilmaydi.
describe("G-91: kontragent nom dublikati", () => {
    const list = [
        { id: 1, name: "Vodiy Star" },
        { id: 2, name: "  vodiy STAR " },
        { id: 3, name: "Vodiy Star Plus" },
    ]

    it("katta-kichik harf va chetdagi bo'shliqsiz solishtiradi", () => {
        expect(normalizeName("  Vodiy STAR ")).toBe("vodiy star")
        expect(sameNameOthers(list, "VODIY star").map((k) => k.id)).toEqual([1, 2])
    })

    it("tahrirlashda o'zini hisobga olmaydi", () => {
        expect(sameNameOthers(list, "vodiy star", 1).map((k) => k.id)).toEqual([2])
        expect(sameNameOthers(list, "   ")).toEqual([])
    })

    it("STIR bo'lsa yoki nom o'zgarmagan bo'lsa tekshiruv kerak emas", () => {
        expect(needsNameCheck("Vodiy Star", "")).toBe(true)
        expect(needsNameCheck("Vodiy Star", "305123456")).toBe(false)
        expect(needsNameCheck("vodiy star ", "", "Vodiy Star")).toBe(false)
        expect(needsNameCheck("Yangi", "", "Vodiy Star")).toBe(true)
        expect(needsNameCheck("  ", "")).toBe(false)
    })
})
