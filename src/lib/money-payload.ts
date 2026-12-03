// Forma summasini serverga yuborish (GARAJ-02-CLEAN-41): `Number(values.amount)` o'rniga.
// Forma (FormNumberInput) summani aniq o'nlik MATN sifatida beradi ("1500.55"). Number() uni
// float'ga o'tkazib, 16+ raqamli qiymatlarda va ilmiy yozuvda ("1e21", "1234567890.123456789")
// aniqlikni yo'qotadi. Backend DecimalField/IntegerField matnni ham, sonni ham qabul qiladi.
//
// Xulq: float xatosi bo'lmagan har qiymatda natija matni eski `JSON.stringify(Number(x))` bilan
// AYNAN bir xil ("1500", "1500.5", "0" — bo'sh matn Number("")=0 kabi "0"). Aniq o'nlik bo'lmagan
// kirishda (harf, NaN, Infinity) eski `Number(x)` qaytadi — xulq o'zgarmaydi.

const DEC_RE = /^([+-])?(\d+\.?\d*|\.\d+)(?:[eE]([+-]?\d+))?$/

export function moneyPayload(value: unknown): string | number {
    if (typeof value === "number") return Number.isFinite(value) ? decimalText(String(value)) ?? value : value
    if (value === null || value === undefined) return Number(value)
    const text = String(value).replace(/[\s\u00a0]/g, "")
    if (text === "") return "0"
    return decimalText(text) ?? Number(value)
}

// "007.50" -> "7.5", "-0" -> "0", "1e3" -> "1000", "+5" -> "5". Yaroqsiz bo'lsa null.
function decimalText(raw: string): string | null {
    const m = DEC_RE.exec(raw)
    if (!m) return null
    const [, sign, bodyRaw, expRaw] = m
    const body = bodyRaw!
    const exp = expRaw ? Number(expRaw) : 0
    if (Math.abs(exp) > 100) return null
    const dot = body.indexOf(".")
    let int = dot === -1 ? body : body.slice(0, dot)
    let frac = dot === -1 ? "" : body.slice(dot + 1)
    if (exp > 0) {
        frac = frac.padEnd(exp, "0")
        int += frac.slice(0, exp)
        frac = frac.slice(exp)
    } else if (exp < 0) {
        int = int.padStart(-exp + 1, "0")
        frac = int.slice(int.length + exp) + frac
        int = int.slice(0, int.length + exp)
    }
    int = int.replace(/^0+(?=\d)/, "") || "0"
    frac = frac.replace(/0+$/, "")
    const unsigned = frac ? `${int}.${frac}` : int
    return sign === "-" && unsigned !== "0" ? `-${unsigned}` : unsigned
}
