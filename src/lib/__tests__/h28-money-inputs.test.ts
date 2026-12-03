import { describe, expect, it } from "vitest"
import { displayAmountDraft, parseWholeAmount, sanitizeAmountDraft } from "../amount-input"
import { feeUsdDirty, feeUsdValue, parseDecimalDraft, sanitizeDecimalDraft } from "../decimal-draft"
import { groupDigits } from "../number-format"

// GARAJ H28: FormNumberInput ishlatmaydigan PUL inputlari — "oldin" (eski onChange nusxasi) va "keyin" jadvali.
const INPUTS = ["1,500,000", "1 500 000", "1500,5", "1,500", "1500000.5"]

// ---- ESKI nusxalar (koddan ko'chirilgan, faqat hujjatlash uchun) ----
const USD_RE = /^\d{0,6}(\.\d{0,2})?$/
function usdOldType(seq: string): string {
    let st = ""
    for (const ch of seq) {
        const v = (st + ch).replace(",", ".")
        if (USD_RE.test(v)) st = v
    }
    return st
}
const usdOldPaste = (raw: string) => {
    const v = raw.replace(",", ".")
    return USD_RE.test(v) ? v : ""
}
const balansOldType = (seq: string) => {
    let st = ""
    for (const ch of seq) st = (st + ch).replace(/[^\d.-]/g, "")
    return st
}
// type="number" (Chrome): yaroqsiz matn joylansa maydon bo'sh bo'ladi, yozishda "," qabul qilinmaydi
const numberOldType = (seq: string) => seq.replace(/[^\d.\-e+]/gi, "")
const numberOldPaste = (raw: string) => (/^-?\d*\.?\d*$/.test(raw) ? raw : "")

// ---- YANGI: onChange = sanitizeDecimalDraft, qiymat = parseDecimalDraft ----
function newType(seq: string, o: { negative?: boolean } = {}) {
    let st = ""
    for (const ch of seq) st = sanitizeDecimalDraft(st + ch, o)
    return st
}
const res = (raw: string, o: { negative?: boolean; maxInt?: number } = {}) => {
    const d = raw.trim() === "" ? ({ ok: true, value: "0", num: 0 } as const) : parseDecimalDraft(raw, 2, o)
    return d.ok ? d.value : d.reason
}

describe("H28 jadval: USD boshqaruv haqi (detail-sections, tax-card)", () => {
    it("OLDIN: '1,500' -> 1.50 USD (jimgina 1000 barobar kichik); '1 500 000' -> 150000, '1500000.5' -> 150000.5 (7-raqam jim tashlanadi)", () => {
        expect(INPUTS.map(usdOldType)).toEqual(["1.50", "150000", "1500.5", "1.50", "150000.5"])
        expect(INPUTS.map(usdOldPaste)).toEqual(["", "", "1500.5", "", ""])
    })
    it("KEYIN: yozish va joylash bir xil; noaniq/kattasi xato, jimgina qiymat yo'q", () => {
        const out = INPUTS.map((i) => {
            const st = newType(i)
            expect(newType(i)).toBe(sanitizeDecimalDraft(i)) // paste = yozish
            const d = feeUsdValue(st)
            return d.ok ? d.value : d.reason
        })
        // "1,500,000" / "1 500 000" minglik -> 7 xona > 6 (USD haq chegarasi) = too_big; kasr 1500,5 -> 1500.5
        expect(out).toEqual(["too_big", "too_big", "1500.5", "ambiguous", "too_big"])
    })
    it("USD haq oddiy qiymatlar saqlanadi: 100, 25.5, 25,5, 1 500, bo'sh = 0", () => {
        expect(["100", "25.5", "25,5", "1 500", "1,500,5", ""].map((s) => { const d = feeUsdValue(s); return d.ok ? d.value : d.reason })).toEqual(["100", "25.5", "25.5", "1500", "invalid", "0"])
    })
    it("feeUsdDirty: noto'g'ri matn ham 'o'zgargan' (bosilganda xabar), teng qiymat emas", () => {
        expect(feeUsdDirty("100", "100.00")).toBe(false)
        expect(feeUsdDirty("1,500", "100")).toBe(true)
        expect(feeUsdDirty("", "0")).toBe(false)
    })
})

describe("H28 jadval: balans (balans-parts, so'm/dollar, manfiy mumkin, kasr 2)", () => {
    it("OLDIN: '1500,5' -> 15005 (10 barobar), '1500000.5' kasr saqlanadi, '1,500' -> 1500", () => {
        expect(INPUTS.map(balansOldType)).toEqual(["1500000", "1500000", "15005", "1500", "1500000.5"])
    })
    it("KEYIN", () => {
        expect(INPUTS.map((i) => res(newType(i, { negative: true }), { negative: true }))).toEqual(["1500000", "1500000", "1500.5", "ambiguous", "1500000.5"])
    })
    it("manfiy: -1 500,5 va '-' faqat boshida", () => {
        expect(res(newType("-1 500,5", { negative: true }), { negative: true })).toBe("-1500.5")
        expect(newType("1-5", { negative: true })).toBe("15")
    })
})

describe("H28 jadval: USD kursi (rate-editor, type=number edi)", () => {
    it("OLDIN: joylangan '1,500,000' -> bo'sh (tugma jimgina o'chiq), '1500,5' -> bo'sh", () => {
        expect(INPUTS.map(numberOldPaste)).toEqual(["", "", "", "", "1500000.5"])
        expect(INPUTS.map(numberOldType)).toEqual(["1500000", "1500000", "15005", "1500", "1500000.5"])
    })
    it("KEYIN: matn + G2 qoidasi; xato xabari ko'rinadi", () => {
        expect(INPUTS.map((i) => res(newType(i)))).toEqual(["1500000", "1500000", "1500.5", "ambiguous", "1500000.5"])
    })
})

describe("H28: allaqachon F12 (butun so'm) qoidasidagi pul inputlari — kassa-close-parts, detail-lines, tax-card (3 summa), kassa/v2/modals", () => {
    const whole = (i: string) => {
        const st = sanitizeAmountDraft(i)
        const r = parseWholeAmount(st)
        return r.ok ? r.digits : r.reason
    }
    it("hozirgi natija (o'zgarmadi)", () => {
        expect(INPUTS.map(whole)).toEqual(["1500000", "1500000", "fraction", "1500", "fraction"])
    })
    it("ko'rsatish: harfma-harf '1,500,000' oraliq qadamda buzilmaydi", () => {
        let st = ""
        for (const ch of "1,500,000") st = sanitizeAmountDraft(st + ch)
        expect(displayAmountDraft(st, groupDigits)).toBe("1,500,000")
        expect(parseWholeAmount(st)).toMatchObject({ ok: true, digits: "1500000" })
    })
})
