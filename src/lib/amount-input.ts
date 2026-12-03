// Butun so'm summasi kiritish: foydalanuvchi yozgan matnni o'qiydi (GARAJ F12 / YANGI-2).
// Oldin `replace(/\D/g, "")` nuqta/vergulni jimgina olib tashlardi: "1500.5" -> 15005 (10 barobar).
// Endi kasr aniq xato (`fraction`) bo'ladi, minglik ajratgichlar (probel, ",", ".") to'g'ri o'qiladi.

export type WholeAmount =
    | { ok: true; digits: string; value: number }
    | { ok: false; reason: "empty" | "fraction" | "invalid" | "too_big" }

export const MAX_AMOUNT_DIGITS = 15 // backend: summa < 1e15

const SPACES = /[\s\u00a0\u202f']/g

/**
 * "1500", "1 500 000", "1,500,000", "1.500.000", "1 500,00" -> butun summa.
 * "1500.5", "1500,5", "0.5" -> `fraction` (kasr noldan farqli).
 * Bitta ajratgich va undan keyin aynan 3 raqam ("1,500", "1.500") — minglik (so'm summasi).
 */
export function parseWholeAmount(raw: string, opts: { trailingSepIsFraction?: boolean | undefined } = {}): WholeAmount {
    const s = raw.replace(SPACES, "")
    if (s === "") return { ok: false, reason: "empty" }
    // Qiymati qayta formatlanadigan maydonlar (state = son): yozib turib "1500." dagi nuqta yo'qolib,
    // keyingi raqam butun songa yopishmasin — oxiridagi ajratgich ham kasr deb rad etiladi.
    if (opts.trailingSepIsFraction && /[.,]$/.test(s)) return { ok: false, reason: "fraction" }
    if (!/^[\d.,]+$/.test(s)) return { ok: false, reason: "invalid" }

    const seps = s.match(/[.,]/g) ?? []
    let int = s
    let frac = ""
    if (seps.length) {
        const kinds = new Set(seps)
        const last = Math.max(s.lastIndexOf("."), s.lastIndexOf(","))
        const after = s.slice(last + 1)
        const before = s.slice(0, last)
        const thousandsOnly = (t: string) => /^\d{1,3}([.,]\d{3})*$/.test(t) && new Set(t.match(/[.,]/g) ?? []).size <= 1
        if (kinds.size === 2) {
            // "1.500,5" / "1,500.5": oxirgi ajratgich o'nlik, u bitta bo'lishi kerak
            if (seps[seps.length - 1] === seps[seps.length - 2]) return { ok: false, reason: "invalid" }
            if (!thousandsOnly(before)) return { ok: false, reason: "invalid" }
            int = before.replace(/[.,]/g, "")
            frac = after
        } else if (seps.length > 1) {
            // "1,500,000": faqat minglik
            if (!thousandsOnly(s)) return { ok: false, reason: "invalid" }
            int = s.replace(/[.,]/g, "")
        } else if (after.length === 3 && before.length >= 1 && before.length <= 3 && before !== "0") {
            int = before + after // "1,500" / "1.500" = 1500
        } else {
            int = before
            frac = after
        }
    }
    if (!/^\d*$/.test(frac)) return { ok: false, reason: "invalid" }
    if (/[1-9]/.test(frac)) return { ok: false, reason: "fraction" }
    if (int === "") int = "0"
    int = int.replace(/^0+(?=\d)/, "")
    if (int.length > MAX_AMOUNT_DIGITS) return { ok: false, reason: "too_big" }
    return { ok: true, digits: int, value: Number(int) }
}

/**
 * Maydon matni (state) uchun. Faqat raqam/probel bo'lsa — faqat raqamlar ("1 500" -> "1500").
 * Ajratgich (nuqta/vergul) bo'lsa — yozilgani o'zgarishsiz qoladi: "1,500,000" ni harfma-harf yozganda
 * "1,500" oraliq qadamda "1500" ga aylanib qolmasin. Harflar tashlanadi. Kasr xatosi saqlashda ushlanadi.
 */
export function sanitizeAmountDraft(raw: string): string {
    const kept = raw.replace(/[^\d\s.,]/g, "").slice(0, 24)
    if (/[.,]/.test(kept)) return kept.replace(SPACES, "")
    return kept.replace(SPACES, "").replace(/^0+(?=\d)/, "").slice(0, MAX_AMOUNT_DIGITS)
}

/** Maydonda ko'rsatiladigan matn: toza raqam bo'lsa minglik probel bilan, aks holda yozilgani. */
export function displayAmountDraft(draft: string, group: (digits: string) => string): string {
    return /^\d+$/.test(draft) ? group(draft) : draft
}
