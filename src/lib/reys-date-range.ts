import { format } from "date-fns"
import { parseDay } from "@/lib/today-iso"

/** Aylanma (trip) oralig'i: "yyyy-MM-dd". `end` bo'sh bo'lsa aylanma ochiq (faqat start dan oldin rad etiladi). */
export type TripDateRange = { start?: string | null | undefined; end?: string | null | undefined }

/** G-66: reys sanasi aylanma oralig'idan tashqarida bo'lsa "before" | "after", aks holda null. Chegara kunlar (start, end) qabul. */
export function reysDateOutOfRange(
    date: string | number | null | undefined,
    range: TripDateRange | undefined,
): "before" | "after" | null {
    if (!date || !range) return null
    const day = String(date).slice(0, 10)
    if (range.start && day < range.start.slice(0, 10)) return "before"
    if (range.end && day > range.end.slice(0, 10)) return "after"
    return null
}

/** react-day-picker `disabled` matchers: aylanma oralig'idan tashqari kunlar tanlanmaydi. */
export function reysDateDisabledMatchers(range: TripDateRange | undefined) {
    const matchers: ({ before: Date } | { after: Date })[] = []
    if (range?.start) matchers.push({ before: parseDay(range.start) })
    if (range?.end) matchers.push({ after: parseDay(range.end) })
    return matchers
}

export const formatRangeDay = (value: string) => format(parseDay(value), "dd.MM.yyyy")

/** G-111: "aylanmani o'zgartirish" — reys sanasi maqsadli aylanma oralig'ida bo'lsin. Logistika reysi (external_id, "garaj:" emas) tekshirilmaydi (server bilan bir xil G-66 istisnosi). */
export function tripFitsReysDate(
    order: { date?: string | null | undefined; external_id?: string | null | undefined } | null | undefined,
    range: TripDateRange | undefined,
): boolean {
    const externalId = String(order?.external_id ?? "").trim()
    if (externalId && !externalId.startsWith("garaj:")) return true
    return reysDateOutOfRange(order?.date, range) === null
}
