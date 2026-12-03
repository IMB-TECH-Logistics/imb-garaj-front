// Pul/son formatlashning yagona manbasi (GARAJ-02-CLEAN-151 / CLEAN-42).
// Bu fayldagi har bir parametr — eski nusxalardagi haqiqiy xatti-harakat farqi
// (yaxlitlash tartibi, minus belgisi, kasr, nol-qiymat). Chaqiruv joylari o'z
// eski chiqishini AYNAN saqlashi uchun shu parametrlarni beradi.

// 1 234 567 — faqat raqamlar qatori uchun (butun qism yoki "-1234"/"1234.5" kabi
// satrlar ham: regex eski nusxalar bilan bir xil, kasr qismi ham guruhlanadi).
// Loyihadagi yagona minus belgisi (oddiy chiziqcha, U+002D): formatlovchilar ham, "+"/"-" belgi
// juftliklari ham shuni ishlatadi. Avval kassa/kontragent sahifalarida "−" (U+2212) aralash edi.
export const MINUS = "-"

export const groupDigits = (digits: string, sep = " ") =>
    digits.replace(/\B(?=(\d{3})+(?!\d))/g, sep)

export interface GroupedOptions {
    /** Kasr xonalari soni (0 = butun). Standart 0. */
    decimals?: number | undefined
    /** Kasr: true — doim `decimals` xonagacha to'ldiriladi ("1.50"); false — keraksiz nollar tashlanadi. Faqat kasr bo'lsa. */
    pad?: boolean | undefined
    /** Minus belgisi. Standart MINUS ("-"): butun loyiha bitta belgi ishlatadi (CLEAN-151). */
    minus?: string | undefined
    /** Mingliklar ajratgichi. Standart oddiy probel. */
    sep?: string | undefined
    /**
     * "abs" (standart, G-78: backend ROUND_HALF_UP): avval modul, keyin Math.round — yarimlik doim
     *   moduli bo'yicha oshadi (-2.5 -> -3).
     * "signed" (eski): Math.round(v * f) / f — manfiy yarimlik (-2.5) yuqoriga ketadi (-2).
     */
    roundOrder?: "abs" | "signed" | undefined
    /** Minus belgisi qaysi qiymatga qarab qo'yiladi: "rounded" (standart; -0.4 -> "0") yoki "raw" (-0.4 -> "-0"). */
    signOn?: "rounded" | "raw" | undefined
    /** NaN/Infinity: "zero" — 0 deb olinadi; "raw" (standart) — "NaN"/"Infinity" matni (eski toString xatti-harakati). */
    nonFinite?: "zero" | "raw" | undefined
}

export function formatGrouped(value: number, o: GroupedOptions = {}): string {
    const {
        decimals = 0,
        pad = false,
        minus = MINUS,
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

// Moliya jadvali/yig'indilari (finance/cols.tsx, finance-main.tsx) pulni 3 kasr xonagacha
// ko'rsatadi (ekran qiymati; nima uchun aynan 3 — tarixiy, backend bilan solishtirilmagan). Bu qiymat
// o'zgarmaydi — faqat nomi aniq: pul uchun roundMoneyUi, litr/km uchun roundQty.
export const MONEY_UI_DECIMALS = 3
export const roundMoneyUi = (value: number) => roundMoney(value, MONEY_UI_DECIMALS)

// Pul BO'LMAGAN miqdorlar (km, litr, m3): qoida pul bilan bir xil (moduli bo'yicha yarim oshadi),
// lekin nomi "pul emas"ligini ko'rsatadi.
export const roundQty = (value: number, decimals = 3) => roundMoney(value, decimals)

/** @deprecated roundMoneyUi (pul) yoki roundQty (km/litr) ishlating; eski import yo'li saqlandi. */
export const roundTo = (value: number, decimals: number) => roundMoney(value, decimals)

// Pul BO'LMAGAN sonlarni ru-RU ko'rinishida chiqarish (nuqta soni, km, miqdor, kurs).
// NBSP saqlanadi (eski toLocaleString("ru-RU") bilan bir xil ekran).
export const formatNumberRu = (value: number, maxFractionDigits = 3) =>
    value.toLocaleString("ru-RU", { maximumFractionDigits: maxFractionDigits })

// Intl (uz-UZ) — butun so'm; "-0" kabi Intl xatti-harakati o'zgarmaydi. Yarimlik moduli bo'yicha (G-78).
const uzInt = new Intl.NumberFormat("uz-UZ")
export const formatIntUz = (value: number) => uzInt.format(value < 0 ? -Math.round(-value) : Math.round(value))

// ru-RU toLocaleString, NBSP -> oddiy probel (km va USD nusxalari).
export const formatIntRu = (value: number) =>
    Math.round(value).toLocaleString("ru-RU").replace(/\u00a0/g, " ")

// Pul (USD) uchun ru-RU: yarimlik moduli bo'yicha (G-78); "-0" xulqi formatIntRu bilan bir xil.
export const formatMoneyIntRu = (value: number) =>
    (value < 0 ? -Math.round(-value) : Math.round(value)).toLocaleString("ru-RU").replace(/\u00a0/g, " ")

// USD (CLEAN-151): IKKI ko'rinish ATAYLAB farq qiladi — bu funksiya nomlarida ko'rinadi:
//   formatUsdCents "$ 1 234,50" (tiyinli, probelli, vergulli) — kontragent/investor hisobi, tiyin muhim;
//   formatUsdInt   "$1 235"     (butun, probelsiz belgi) — ijara/moliyaviy hisobot, ixcham jadval.
// Ikkalasida minus MINUS, yarimlik moduli bo'yicha. Bitta ko'rinishga keltirish — biznes qarori (QOLDI:
// qaysi sahifada tiyin ko'rinishi kerakligini mahsulot egasi belgilaydi).
export function formatUsdCents(value: number): string {
    const cents = roundMoney(value * 100)
    const abs = Math.abs(cents)
    const whole = groupDigits(Math.floor(abs / 100).toString())
    const frac = abs % 100
    return `${cents < 0 ? MINUS : ""}$ ${whole}${frac ? `,${String(frac).padStart(2, "0")}` : ""}`
}
export const formatUsdInt = (value: number) => `$${formatMoneyIntRu(value)}`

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
