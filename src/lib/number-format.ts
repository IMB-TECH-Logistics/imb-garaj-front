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
     * "abs" (standart, G-78: backend ROUND_HALF_UP): avval modul, keyin Math.round — yarimlik doim
     *   moduli bo'yicha oshadi (-2.5 -> -3).
     * "signed" (eski): Math.round(v * f) / f — manfiy yarimlik (-2.5) yuqoriga ketadi (-2).
     */
    roundOrder?: "abs" | "signed"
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
        roundOrder = "abs",
        signOn = "rounded",
        nonFinite = "raw",
    } = o
    const f = 10 ** decimals
    const x = nonFinite === "zero" && !Number.isFinite(value) ? 0 : value
    let mag: number
    let neg: boolean
    if (roundOrder === "abs") {
        mag = Math.round(Math.abs(x) * f) / f
        // "rounded": yaxlitlangach 0 bo'lsa minus yo'q (-0.4 -> "0"); "raw": xom qiymatga qarab (-0.4 -> "-0")
        neg = signOn === "raw" ? x < 0 : x < 0 && mag !== 0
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

// Pul yaxlitlash (G-78, backend ROUND_HALF_UP): 0,5 moduli bo'yicha oshadi (-2.5 -> -3).
// Math.round(-2.5) = -2 edi; bu yerda Math.sign * Math.round(|v|). Manfiy nol (-0) qaytmaydi.
export const roundMoney = (value: number, decimals = 0) => {
    const f = 10 ** decimals
    const r = Math.round(Math.abs(value) * f) / f
    return value < 0 && r !== 0 ? -r : r
}

// round3 nusxalari (pul, 3 xona): roundMoney(v, d)
export const roundTo = (value: number, decimals: number) => roundMoney(value, decimals)

// Intl (uz-UZ) — butun so'm; "-0" kabi Intl xatti-harakati o'zgarmaydi. Yarimlik moduli bo'yicha (G-78).
const uzInt = new Intl.NumberFormat("uz-UZ")
export const formatIntUz = (value: number) => uzInt.format(value < 0 ? -Math.round(-value) : Math.round(value))

// ru-RU toLocaleString, NBSP -> oddiy probel (km va USD nusxalari).
export const formatIntRu = (value: number) =>
    Math.round(value).toLocaleString("ru-RU").replace(/\u00a0/g, " ")

// Pul (USD) uchun ru-RU: yarimlik moduli bo'yicha (G-78); "-0" xulqi formatIntRu bilan bir xil.
export const formatMoneyIntRu = (value: number) =>
    (value < 0 ? -Math.round(-value) : Math.round(value)).toLocaleString("ru-RU").replace(/\u00a0/g, " ")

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
