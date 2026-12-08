import { describe, expect, it } from "vitest"
import { reysDateDisabledMatchers, reysDateOutOfRange, tripFitsReysDate } from "../reys-date-range"

describe("G-66 reysDateOutOfRange", () => {
    const closed = { start: "2026-09-01", end: "2026-09-10" }

    it("oraliqdan tashqari kunlarni aniqlaydi", () => {
        expect(reysDateOutOfRange("2026-08-31", closed)).toBe("before")
        expect(reysDateOutOfRange("2026-12-31", closed)).toBe("after")
    })

    it("chegara kunlar (start, end) qabul", () => {
        expect(reysDateOutOfRange("2026-09-01", closed)).toBeNull()
        expect(reysDateOutOfRange("2026-09-10", closed)).toBeNull()
        expect(reysDateOutOfRange("2026-09-05", closed)).toBeNull()
    })

    it("ochiq aylanmada faqat start dan oldin rad", () => {
        const open = { start: "2026-09-01", end: null }
        expect(reysDateOutOfRange("2026-08-31", open)).toBe("before")
        expect(reysDateOutOfRange("2030-01-01", open)).toBeNull()
    })

    it("oraliq yoki sana yo'q bo'lsa tekshirilmaydi", () => {
        expect(reysDateOutOfRange("2026-12-31", undefined)).toBeNull()
        expect(reysDateOutOfRange("", closed)).toBeNull()
    })

    it("kalendar matcherlari start dan oldin va end dan keyin", () => {
        const m = reysDateDisabledMatchers(closed)
        expect(m).toHaveLength(2)
        expect(reysDateDisabledMatchers({ start: "2026-09-01" })).toHaveLength(1)
        expect(reysDateDisabledMatchers(undefined)).toHaveLength(0)
    })
})

describe("G-111 tripFitsReysDate (aylanmani o'zgartirish)", () => {
    const october = { start: "2026-10-01", end: "2026-10-31" }
    const november = { start: "2026-11-01", end: null }

    it("reys sanasini qamramaydigan aylanma to'g'ri kelmaydi", () => {
        expect(tripFitsReysDate({ date: "2026-10-24" }, november)).toBe(false)
        expect(tripFitsReysDate({ date: "2026-11-05" }, october)).toBe(false)
    })

    it("chegara kunlar va ochiq aylanma qabul", () => {
        expect(tripFitsReysDate({ date: "2026-10-01" }, october)).toBe(true)
        expect(tripFitsReysDate({ date: "2026-10-31" }, october)).toBe(true)
        expect(tripFitsReysDate({ date: "2027-03-01" }, november)).toBe(true)
    })

    it("logistika reysi tekshirilmaydi, garaj: prefiksi tekshiriladi", () => {
        expect(tripFitsReysDate({ date: "2026-10-24", external_id: "LOG-1" }, november)).toBe(true)
        expect(tripFitsReysDate({ date: "2026-10-24", external_id: "garaj:7" }, november)).toBe(false)
        expect(tripFitsReysDate({ date: "2026-10-24", external_id: "  " }, november)).toBe(false)
    })

    it("reys yoki sana yo'q bo'lsa filtrlanmaydi", () => {
        expect(tripFitsReysDate(null, october)).toBe(true)
        expect(tripFitsReysDate({ date: "" }, october)).toBe(true)
    })
})
