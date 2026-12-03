export const APP_TIME_ZONE = "Asia/Tashkent"

const dayParts = new Intl.DateTimeFormat("en-US", {
    timeZone: APP_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
})

export function todayIso(now: Date = new Date()) {
    const parts = Object.fromEntries(
        dayParts.formatToParts(now).map((p) => [p.type, p.value]),
    )
    return `${parts.year}-${parts.month}-${parts.day}`
}

const timeParts = new Intl.DateTimeFormat("en-GB", {
    timeZone: APP_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
})

const partsOf = (d: Date) =>
    Object.fromEntries(timeParts.formatToParts(d).map((p) => [p.type, p.value])) as Record<string, string>

/** Toshkent kalendar kunini mahalliy Date sifatida qaytaradi (date-fns startOfMonth va h.k. uchun). */
export function todayDate(now: Date = new Date()) {
    const [y, m, d] = todayIso(now).split("-").map(Number)
    return new Date(y!, m! - 1, d!)
}

/** Toshkent vaqti bilan "dd/MM/yyyy HH:mm" (brauzer mintaqasidan mustaqil). */
export function formatTashkent(iso: string | Date) {
    const p = partsOf(new Date(iso))
    return `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}`
}

/** `datetime-local` maydoni uchun "yyyy-MM-ddTHH:mm" — Toshkent vaqti bilan. */
export function toTashkentInput(iso: string | Date) {
    const p = partsOf(new Date(iso))
    return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`
}

/** `datetime-local` qiymatini (Toshkent vaqti) UTC ISO satriga aylantiradi. */
export function tashkentInputToIso(value: string) {
    const v = value.replace(" ", "T")
    return new Date(`${v.length === 16 ? `${v}:00` : v}+05:00`).toISOString()
}

/** "yyyy-MM-dd" (yoki ISO boshi) ni mahalliy yarim tunga aylantiradi — `new Date("yyyy-MM-dd")` UTC yarim tun bo'lib, manfiy mintaqada oldingi kunga tushadi. */
export function parseDay(value: string) {
    const [y, m, d] = value.slice(0, 10).split("-").map(Number)
    return new Date(y!, m! - 1, d!)
}
