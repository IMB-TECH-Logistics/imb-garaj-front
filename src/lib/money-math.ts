// Pul qo'shish/ayirish/ko'paytirish — ANIQ (o'nlik) hisob (GARAJ-02-CLEAN-41).
// `0.1 + 0.2 = 0.30000000000000004` kabi float xatosi bo'lmasligi uchun qiymatlar
// o'nlik satr -> BigInt (mantissa, kasr xonalari) ga o'tkaziladi, hisob butun sonlarda
// bajariladi va natija eng yaqin Number ga qaytariladi. Tashqi kutubxona (big.js) yo'q:
// loyihada o'rnatilmagan, BigInt yetarli.
//
// Xulq: float xatosi bo'lmagan qiymatlarda natija eski `a + b` bilan BAYTMA-BAYT bir xil.
// Number() qabul qilmaydigan/cheksiz qiymat bo'lsa, eski float hisobiga qaytadi (NaN saqlanadi).

type Dec = readonly [bigint, number] // [mantissa, kasr xonalari]

const DEC_RE = /^([+-])?(\d+\.?\d*|\.\d+)(?:[eE]([+-]?\d+))?$/

function parseDec(v: unknown): Dec | null {
    let text: string
    if (typeof v === "number") {
        if (!Number.isFinite(v)) return null
        text = String(v)
    } else if (typeof v === "string") {
        text = v.trim()
        if (text === "") return [0n, 0]
    } else if (v === null) {
        return [0n, 0]
    } else if (typeof v === "boolean") {
        return [v ? 1n : 0n, 0]
    } else {
        return null
    }
    const m = DEC_RE.exec(text)
    if (!m) return null
    const [, sign, bodyRaw, expRaw] = m
    const body = bodyRaw!
    const dot = body.indexOf(".")
    const digits = body.replace(".", "")
    let scale = dot === -1 ? 0 : body.length - dot - 1
    let mant = BigInt(digits)
    const exp = expRaw ? Number(expRaw) : 0
    if (Math.abs(exp) > 300) return null
    scale -= exp
    if (scale < 0) {
        mant *= 10n ** BigInt(-scale)
        scale = 0
    }
    return [sign === "-" ? -mant : mant, scale]
}

function toNumber([mant, scale]: Dec): number {
    if (mant === 0n) return 0
    const neg = mant < 0n
    const digits = (neg ? -mant : mant).toString().padStart(scale + 1, "0")
    const int = digits.slice(0, digits.length - scale)
    const frac = digits.slice(digits.length - scale)
    return Number(`${neg ? "-" : ""}${int}${frac ? `.${frac}` : ""}`)
}

function align(a: Dec, b: Dec): [bigint, bigint, number] {
    const s = Math.max(a[1], b[1])
    return [a[0] * 10n ** BigInt(s - a[1]), b[0] * 10n ** BigInt(s - b[1]), s]
}

/** Eski Number() xulqi: parse bo'lmasa float hisobi uchun. */
const num = (v: unknown) => Number(v)

/** a + b (aniq). */
export function addMoney(a: unknown, b: unknown): number {
    const x = parseDec(a)
    const y = parseDec(b)
    if (!x || !y) return num(a) + num(b)
    const [p, q, s] = align(x, y)
    return toNumber([p + q, s])
}

/** a - b (aniq). */
export function subMoney(a: unknown, b: unknown): number {
    const x = parseDec(a)
    const y = parseDec(b)
    if (!x || !y) return num(a) - num(b)
    const [p, q, s] = align(x, y)
    return toNumber([p - q, s])
}

/** a * b (aniq) — miqdor * narx kabi. */
export function mulMoney(a: unknown, b: unknown): number {
    const x = parseDec(a)
    const y = parseDec(b)
    if (!x || !y) return num(a) * num(b)
    return toNumber([x[0] * y[0], x[1] + y[1]])
}

/** Qiymatlar yig'indisi (aniq). Bo'sh ro'yxat = 0. */
export function sumMoney(values: Iterable<unknown>): number {
    let acc: Dec = [0n, 0]
    let plain = 0
    let fallback = false
    for (const v of values) {
        const d = parseDec(v)
        if (!d) {
            fallback = true
            plain += num(v)
            continue
        }
        const [p, q, s] = align(acc, d)
        acc = [p + q, s]
        plain += num(v)
    }
    return fallback ? plain : toNumber(acc)
}

/** Obyektlar ro'yxatidan `pick` bilan olingan summalar yig'indisi. */
export function sumMoneyBy<T>(items: Iterable<T>, pick: (item: T) => unknown): number {
    const values: unknown[] = []
    for (const it of items) values.push(pick(it))
    return sumMoney(values)
}
