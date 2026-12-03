/**
 * CLEAN-45: pul yozuvi yaratuvchi so'rovlarga `Idempotency-Key` (UUID) qo'shish.
 *
 * Backend (resources/duplicate_submit.py) bir xil kalit bilan takroriy so'rovga 24 soat ichida
 * yangi yozuv yaratmay oldingi javobni qaytaradi. Kalit har forma yuborishida BITTA: xato yoki
 * tarmoq uzilishidan keyin qayta urinish o'sha kalit bilan ketadi, muvaffaqiyatdan keyin kalit
 * unutiladi (ataylab yana bir xil yozuv yuborilsa — yangi kalit).
 */

/** Backendda `guarded(...)` bilan himoyalangan POST yo'llari (boshida/oxirida `/` bo'lmasligi mumkin). */
const GUARDED_URL_PATTERNS: RegExp[] = [
    /(^|\/)checkout\/(order|vehicle)-cashflows$/,
    /(^|\/)checkout\/payment-requests$/,
    /(^|\/)checkout\/bank\/(income|expense|requests\/decision|import\/confirm)$/,
    /(^|\/)checkout\/kassa-v2\/(income|expense|requests)$/,
    /(^|\/)checkout\/kassa-v2\/trips\/\d+\/(close|extra-salary|split|move-item)$/,
    /(^|\/)manager\/cashflow$/,
    /(^|\/)manager\/trips\/\d+\/swap-orders$/,
    /(^|\/)manager\/orders\/import-logistics$/,
]

export const IDEMPOTENCY_HEADER = "Idempotency-Key"

export const isIdempotentUrl = (url: string): boolean => {
    const clean = url.split("?")[0]!.replace(/\/+$/, "")
    return GUARDED_URL_PATTERNS.some((re) => re.test(clean))
}

export const newIdempotencyKey = (): string =>
    typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}-${Math.random().toString(16).slice(2)}`

/** `config.headers` ga kalitni qo'shadi (allaqachon berilgan bo'lsa tegmaydi). */
export const withIdempotencyKey = <C extends { headers?: object | undefined }>(config: C | undefined, key: string): C => ({
    ...(config as C),
    headers: { [IDEMPOTENCY_HEADER]: key, ...(config?.headers ?? {}) },
})
