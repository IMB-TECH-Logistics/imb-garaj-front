// Pul/son formatlashning yagona manbasi (GARAJ-02-CLEAN-151 / CLEAN-42).
// Bu fayldagi har bir parametr — eski nusxalardagi haqiqiy xatti-harakat farqi
// (yaxlitlash tartibi, minus belgisi, kasr, nol-qiymat). Chaqiruv joylari o'z
// eski chiqishini AYNAN saqlashi uchun shu parametrlarni beradi.

// 1 234 567 — faqat raqamlar qatori uchun (butun qism yoki "-1234"/"1234.5" kabi
// satrlar ham: regex eski nusxalar bilan bir xil, kasr qismi ham guruhlanadi).
export const groupDigits = (digits: string, sep = " ") =>
    digits.replace(/\B(?=(\d{3})+(?!\d))/g, sep)

export interface GroupedOptions {
    /** Kasr xonalari soni (0 = butun). Standart 0. */
    decimals?: number
    /** Kasr: true — doim `decimals` xonagacha to'ldiriladi ("1.50"); false — keraksiz nollar tashlanadi. Faqat kasr bo'lsa. */
    pad?: boolean
    /** Minus belgisi: "-" (standart) yoki "−" (U+2212). */
    minus?: string
    /** Mingliklar ajratgichi. Standart oddiy probel. */
    sep?: string
    /**
     * "signed" (standart): Math.round(v * f) / f, keyin modul — manfiy yarimlik (-2.5) yuqoriga ketadi.
     * "abs": avval modul, keyin Math.round — yarimlik doim moduli bo'yicha oshadi.
     */
    roundOrder?: "signed" | "abs"
    /** Minus belgisi qaysi qiymatga qarab qo'yiladi: "rounded" (standart; -0.4 -> "0") yoki "raw" (-0.4 -> "-0"). */
    signOn?: "rounded" | "raw"
    /** NaN/Infinity: "zero" — 0 deb olinadi; "raw" (standart) — "NaN"/"Infinity" matni (eski toString xatti-harakati). */
    nonFinite?: "zero" | "raw"
}

export function formatGrouped(value: number, o: GroupedOptions = {}): string {
    const {
        decimals = 0,
        pad = false,
        minus = "-",
        sep = " ",
        roundOrder = "signed",
        signOn = "rounded",
        nonFinite = "raw",
    } = o
    const f = 10 ** decimals
    const x = nonFinite === "zero" && !Number.isFinite(value) ? 0 : value
    let mag: number
    let neg: boolean
    if (roundOrder === "abs") {
        mag = Math.round(Math.abs(x) * f) / f
        neg = x < 0
    } else {
        const r = Math.round(x * f) / f
        mag = Math.abs(r)
        neg = (signOn === "raw" ? x : r) < 0
    }
    const text = mag.toString()
    // decimals=0 da eski nusxalar satrni bo'lmagan ("1.5e+21" butun qolgan)
    const [int, dec] = decimals > 0 ? text.split(".") : [text, undefined]
    let tail = ""
    if (decimals > 0 && dec) tail = `.${pad ? dec.padEnd(decimals, "0") : dec}`
    return (neg ? minus : "") + groupDigits(int, sep) + tail
}

// Math.round(v * 10^d) / 10^d (round3 nusxalari)
export const roundTo = (value: number, decimals: number) => {
    const f = 10 ** decimals
    return Math.round(value * f) / f
}

// Intl (uz-UZ) — butun so'm; "-0" kabi Intl xatti-harakati o'zgarmaydi.
const uzInt = new Intl.NumberFormat("uz-UZ")
export const formatIntUz = (value: number) => uzInt.format(Math.round(value))

// ru-RU toLocaleString, NBSP -> oddiy probel (km va USD nusxalari).
export const formatIntRu = (value: number) =>
    Math.round(value).toLocaleString("ru-RU").replace(/ /g, " ")

export interface CompactTier {
    /** Shu chegaradan (kiritilgan) boshlanadi */
    min: number
    div: number
    decimals: number
    /** Raqamdan keyin yoziladigan qo'shimcha (probel kerak bo'lsa o'zi bilan) */
    suffix: string
}

export interface CompactOptions {
    /** Katta -> kichik tartibda */
    tiers: CompactTier[]
    /** true: chegara |v| bilan solishtiriladi; false: v bilan (manfiy qiymat hech qachon qisqarmaydi) */
    abs: boolean
    /** Hech bir chegaraga tushmasa: "string" -> String(v); "fixed0" -> v.toFixed(0) */
    fallback: "string" | "fixed0"
}

export function formatCompact(v: number, { tiers, abs, fallback }: CompactOptions): string {
    const m = abs ? Math.abs(v) : v
    for (const t of tiers) {
        if (m >= t.min) return (v / t.div).toFixed(t.decimals) + t.suffix
    }
    return fallback === "string" ? String(v) : v.toFixed(0)
}

// "M"/"K" qisqartmasi (grafik o'qlari): flow-chart va cashflow-forecast nusxalari
export const MK_TIERS: CompactTier[] = [
    { min: 1_000_000, div: 1_000_000, decimals: 1, suffix: "M" },
    { min: 1_000, div: 1_000, decimals: 0, suffix: "K" },
]
