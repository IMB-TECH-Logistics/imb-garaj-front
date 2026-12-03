import { describe, expect, it } from "vitest"
import { displayAmountDraft, parseWholeAmount, sanitizeAmountDraft } from "../amount-input"
import { groupDigits } from "../number-format"

const ok = (raw: string) => {
    const p = parseWholeAmount(raw)
    return p.ok ? p.digits : p.reason
}

describe("parseWholeAmount", () => {
    it("oddiy butun summalar avvalgidek", () => {
        expect(ok("0")).toBe("0")
        expect(ok("1500")).toBe("1500")
        expect(ok("007")).toBe("7")
        expect(ok("999999999999999")).toBe("999999999999999")
    })
    it("minglik ajratgichlar: probel, vergul, nuqta, NBSP", () => {
        expect(ok("1 500 000")).toBe("1500000")
        expect(ok("1 500 000")).toBe("1500000")
        expect(ok("1,500,000")).toBe("1500000")
        expect(ok("1.500.000")).toBe("1500000")
        expect(ok("1,500")).toBe("1500")
        expect(ok("1.500")).toBe("1500")
        expect(ok("1.500.000,00")).toBe("1500000")
        expect(ok("1,500,000.00")).toBe("1500000")
    })
    it("kasr jimgina tushmaydi: 10 barobar xato yo'q", () => {
        expect(ok("1500.5")).toBe("fraction")
        expect(ok("1500,5")).toBe("fraction")
        expect(ok("0.5")).toBe("fraction")
        expect(ok("0,5")).toBe("fraction")
        expect(ok("1500000.01")).toBe("fraction")
        expect(ok("1,500,000.5")).toBe("fraction")
        expect(ok("12.5")).toBe("fraction")
    })
    it("nol kasr butun hisoblanadi", () => {
        expect(ok("1500.00")).toBe("1500")
        expect(ok("1500,0")).toBe("1500")
        expect(ok("1500.")).toBe("1500")
    })
    it("bo'sh, noto'g'ri, juda katta", () => {
        expect(ok("")).toBe("empty")
        expect(ok("   ")).toBe("empty")
        expect(ok("abc")).toBe("invalid")
        expect(ok("-5")).toBe("invalid")
        expect(ok("1.2.3")).toBe("invalid")
        expect(ok("1e3")).toBe("invalid")
        expect(ok("1,50,000")).toBe("invalid")
        expect(ok("1000000000000000")).toBe("too_big")
    })
})

describe("trailingSepIsFraction", () => {
    it("oxirgi ajratgich rad etiladi (qayta formatlanadigan maydon)", () => {
        const p = parseWholeAmount("1 500.", { trailingSepIsFraction: true })
        expect(p.ok).toBe(false)
        expect(parseWholeAmount("1 500", { trailingSepIsFraction: true }).ok).toBe(true)
    })
})

describe("sanitizeAmountDraft", () => {
    it("toza butun -> faqat raqamlar", () => {
        expect(sanitizeAmountDraft("1 500 000")).toBe("1500000")
        expect(sanitizeAmountDraft("0012")).toBe("12")
        expect(sanitizeAmountDraft("")).toBe("")
    })
    it("ajratgichli matn harfma-harf yozilganda oraliq qadam o'zgarmaydi", () => {
        let draft = ""
        for (const ch of "1,500,000") draft = sanitizeAmountDraft(draft + ch)
        expect(draft).toBe("1,500,000")
        expect(ok(draft)).toBe("1500000")
    })
    it("kasrni jimgina o'zgartirmaydi", () => {
        expect(sanitizeAmountDraft("1500.5")).toBe("1500.5")
        expect(sanitizeAmountDraft("1500,5")).toBe("1500,5")
        expect(sanitizeAmountDraft("1500.")).toBe("1500.")
    })
    it("harflar tashlanadi", () => {
        expect(sanitizeAmountDraft("15a00")).toBe("1500")
    })
})

describe("displayAmountDraft", () => {
    it("raqam -> guruhlangan, boshqa -> yozilgani", () => {
        expect(displayAmountDraft("1500000", groupDigits)).toBe("1 500 000")
        expect(displayAmountDraft("1500.5", groupDigits)).toBe("1500.5")
    })
})
