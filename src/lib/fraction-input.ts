// Kasrli summa maydoni (FormNumberInput decimalScale > 0) uchun kiritish qoidasi (GARAJ G2).
// Oldin vergul har doim o'nlik ajratgich edi: "1,500,000" -> 1.50 (jimgina million barobar kichik).
// Endi F12 (amount-input) bilan bir xil: bir nechta ajratgich guruhi — minglik; oxirgi ajratgichdan keyin
// 1-2 raqam — o'nlik; bitta ajratgich + aynan 3 raqam ("1,500") — NOANIQ: xato, taxmin qilinmaydi.

const SPACES = /[\s\u00a0\u202f']/g

/** RNF kasr xonasini bittaga ko'p qabul qilsin (3 raqamli "1,500" ni ko'rib xato qila olishi uchun). */
export function relaxedScale(scale: number): number {
    return Math.max(scale + 1, 3)
}

export type FractionParse =
    | { ok: true; value: string }
    | { ok: false; reason: "empty" | "invalid" | "ambiguous" | "scale" }

const thousandsOnly = (t: string) => /^\d{1,3}([.,]\d{3})*$/.test(t) && new Set(t.match(/[.,]/g) ?? []).size <= 1

/** Joylangan/to'liq matnni o'qiydi: "1,500,000" -> "1500000", "1500,5" -> "1500.5", "1,500" -> ambiguous. */
export function parseFractionAmount(raw: string, scale: number): FractionParse {
    const s = raw.replace(SPACES, "")
    if (s === "") return { ok: false, reason: "empty" }
    if (!/^[\d.,]+$/.test(s)) return { ok: false, reason: "invalid" }
    const seps = s.match(/[.,]/g) ?? []
    let int = s
    let frac = ""
    if (seps.length) {
        const last = Math.max(s.lastIndexOf("."), s.lastIndexOf(","))
        const after = s.slice(last + 1)
        const before = s.slice(0, last)
        const kinds = new Set(seps)
        if (kinds.size === 2) {
            if (seps[seps.length - 1] === seps[seps.length - 2]) return { ok: false, reason: "invalid" }
            if (!thousandsOnly(before)) return { ok: false, reason: "invalid" }
            int = before.replace(/[.,]/g, "")
            frac = after
        } else if (seps.length > 1) {
            if (!thousandsOnly(s)) return { ok: false, reason: "invalid" }
            int = s.replace(/[.,]/g, "")
        } else if (after.length === 3) {
            return { ok: false, reason: "ambiguous" }
        } else {
            int = before
            frac = after
        }
    }
    if (frac.length > scale) return { ok: false, reason: "scale" }
    if (int === "") int = "0"
    int = int.replace(/^0+(?=\d)/, "")
    if (int.length > 15) return { ok: false, reason: "invalid" }
    return { ok: true, value: frac ? `${int}.${frac}` : int }
}

/** Maydon qiymati (state, "." o'nlik) ruxsat etilgan kasr xonasidan oshdimi: "1.500" (scale 2) — noaniq/xato. */
export function overScale(value: unknown, scale: number): boolean {
    const s = value === null || value === undefined ? "" : String(value)
    const dot = s.indexOf(".")
    return dot >= 0 && s.length - dot - 1 > scale
}

export type FracState = {
    /** Birinchi yozilgan ajratgich (hali o'nlik yoki minglik ekani noma'lum). */
    kind: "," | "." | null
    /** Minglik rejimi: ajratgich minglik deb tasdiqlangan. */
    open: boolean
    tk: "," | "." | null
    /** Minglik rejimida oxirgi ajratgichdan keyingi raqamlar soni. */
    count: number
}
export const FRAC_FRESH: FracState = { kind: null, open: false, tk: null, count: 0 }

export type SepResult =
    | { action: "reject"; st: FracState }
    | { action: "set"; text: string; st: FracState }

/**
 * "," yoki "." bosildi (kursor oxirida). `text` — maydondagi matn probelsiz, o'nlik ".".
 * "set": maydon matni shunga almashadi; "reject": tugma yutiladi va xato ko'rsatiladi.
 */
export function sepKey(st: FracState, text: string, key: "," | "."): SepResult {
    const hasDec = text.includes(".")
    const [i, f = ""] = text.split(".")
    const intDigits = i!.replace(/\D/g, "")
    const rej: SepResult = { action: "reject", st }
    if (st.open) {
        if (key === st.tk) return !hasDec && st.count === 3 ? { action: "set", text, st: { ...st, count: 0 } } : rej
        if (hasDec || st.count !== 3) return rej
        return { action: "set", text: text + ".", st: { ...FRAC_FRESH } }
    }
    if (!hasDec) return { action: "set", text: (text === "" ? "0" : text) + ".", st: { ...FRAC_FRESH, kind: key } }
    if (f.length === 3 && st.kind) {
        const sig = intDigits.replace(/^0+/, "")
        if (sig === "" || sig.length > 3) return rej
        const merged = intDigits + f
        return key === st.kind
            ? { action: "set", text: merged, st: { kind: null, open: true, tk: key, count: 0 } }
            : { action: "set", text: merged + ".", st: { ...FRAC_FRESH } }
    }
    return rej
}

/** Raqam bosildi (kursor oxirida). Minglik guruhi 3 dan oshsa xato. */
export function fracDigit(st: FracState): { st: FracState; error: boolean } {
    if (!st.open) return { st, error: false }
    const count = st.count + 1
    return { st: { ...st, count }, error: count > 3 }
}

/** Minglik rejimi to'liq emas ("1,500," yoki "1,50") — xato. */
export function fracIncomplete(st: FracState): boolean {
    return st.open && st.count !== 3
}
