// Kasrli pul maydoni matni (state = yozilgan matn): USD haq, balans, kurs (GARAJ H28).
// Yangi parser YO'Q: parseFractionAmount (G2) qoidasi qayta ishlatiladi: "1,500,000" minglik,
// "1500,5" o'nlik, "1,500" noaniq (xato, taxmin qilinmaydi). Oldin vergul "." ga almashtirilib
// regex bilan "1,500" -> "1.50" (jimgina 1000 barobar kichik), type=number esa "1,500,000" ni bo'sh qilardi.
import { parseFractionAmount } from "./fraction-input"

export type DecimalDraft =
    | { ok: true; value: string; num: number }
    | { ok: false; reason: "empty" | "invalid" | "ambiguous" | "scale" | "too_big" | "negative" }

/** Faqat raqam, probel, nuqta, vergul (va ixtiyoriy yetakchi "-") qoladi. Ajratgichli matn o'zgartirilmaydi. */
export function sanitizeDecimalDraft(raw: string, opts: { negative?: boolean } = {}): string {
    const neg = opts.negative && raw.trimStart().startsWith("-") ? "-" : ""
    return neg + raw.replace(/[^\d\s.,]/g, "").slice(0, 24)
}

/** Maydon matnini o'qiydi. `maxInt` — butun qism xonalari chegarasi (USD haq: 6). */
export function parseDecimalDraft(
    raw: string,
    scale: number,
    opts: { negative?: boolean; maxInt?: number } = {},
): DecimalDraft {
    let s = raw.trim()
    let sign = 1
    if (s.startsWith("-")) {
        if (!opts.negative) return { ok: false, reason: "negative" }
        sign = -1
        s = s.slice(1)
    }
    const r = parseFractionAmount(s, scale)
    if (!r.ok) return { ok: false, reason: r.reason }
    const intLen = r.value.split(".")[0]!.replace(/^0+(?=\d)/, "").length
    if (opts.maxInt !== undefined && intLen > opts.maxInt) return { ok: false, reason: "too_big" }
    return { ok: true, value: (sign < 0 && Number(r.value) !== 0 ? "-" : "") + r.value, num: sign * Number(r.value) }
}

/** i18n kaliti + o'zgaruvchilar (validation.amount_fraction {{scale}} bor). */
export function decimalDraftError(d: Extract<DecimalDraft, { ok: false }>, scale: number): { key: string; vars: { scale: number } } {
    if (d.reason === "ambiguous" || d.reason === "scale") return { key: "validation.amount_fraction", vars: { scale } }
    if (d.reason === "too_big") return { key: "fin_report.tf.amount_too_big", vars: { scale } }
    return { key: "fin_report.tf.amount_invalid", vars: { scale } }
}

/** USD boshqaruv haqi: kasr 2 xona, butun qism 6 xonagacha; bo'sh matn = 0 (oldingi xulq). */
export function feeUsdValue(raw: string): DecimalDraft {
    return raw.trim() === "" ? { ok: true, value: "0", num: 0 } : parseDecimalDraft(raw, 2, { maxInt: 6 })
}

/** Saqlash tugmasi: matn serverdagi qiymatdan farq qilsa (yoki noto'g'ri bo'lsa — bosilganda xabar chiqadi). */
export function feeUsdDirty(raw: string, server: string | number | null | undefined): boolean {
    const d = feeUsdValue(raw)
    return !d.ok || d.num !== Number(server ?? 0)
}
