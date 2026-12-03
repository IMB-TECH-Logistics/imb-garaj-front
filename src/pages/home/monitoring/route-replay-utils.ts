import type { TFunction } from "i18next"

export type ReplayPoint = { t: number; lat: number; lng: number; speed: number }
export type ReplayStatus = {
    status: number
    start: number
    end: number
    order?: number | null | undefined
    from?: string | null | undefined
    to?: string | null | undefined
    routeKm?: number | null | undefined
    rowKey?: string | null | undefined
    kind?: string | null | undefined
    fuel?: number | null | undefined
    externalId?: string | null | undefined
}

export const RATE = 900
export const GAP_MS = 15 * 60 * 1000
export const STOP_MIN_MS = 20 * 60 * 1000
export const CHART_W = 600
export const CHART_H = 96
export const PAD_TOP = 8
export const BUCKETS = 240

export const clockFormat = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Tashkent",
    hour: "2-digit",
    minute: "2-digit",
})
export const secondsFormat = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Tashkent",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
})
export const dateClockFormat = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Tashkent",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
})

export function indexAt(points: ReplayPoint[], t: number) {
    let lo = 0
    let hi = points.length - 1
    while (lo < hi) {
        const mid = (lo + hi + 1) >> 1
        if (points[mid]!.t <= t) lo = mid
        else hi = mid - 1
    }
    return lo
}

export function metres(a: ReplayPoint, b: ReplayPoint) {
    const r = Math.PI / 180
    const h =
        Math.sin(((b.lat - a.lat) * r) / 2) ** 2 +
        Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2
    return 2 * 6371000 * Math.asin(Math.sqrt(h))
}

export function legLength(a: ReplayPoint, b: ReplayPoint) {
    const dt = b.t - a.t
    if (dt <= 0 || dt > GAP_MS) return 0
    const d = metres(a, b)
    return (d / dt) * 3600 < 180 ? d : 0
}

export function cumulative(points: ReplayPoint[]) {
    const out = [0]
    for (let i = 1; i < points.length; i++) out.push(out[i - 1]! + legLength(points[i - 1]!, points[i]!))
    return out
}

export function bearing(a: ReplayPoint, b: ReplayPoint) {
    const r = Math.PI / 180
    const y = Math.sin((b.lng - a.lng) * r) * Math.cos(b.lat * r)
    const x = Math.cos(a.lat * r) * Math.sin(b.lat * r) - Math.sin(a.lat * r) * Math.cos(b.lat * r) * Math.cos((b.lng - a.lng) * r)
    return ((Math.atan2(y, x) / r) + 360) % 360
}

export function headingAt(points: ReplayPoint[], i: number) {
    for (let k = i; k < points.length - 1; k++) {
        if (points[k]!.lat !== points[k + 1]!.lat || points[k]!.lng !== points[k + 1]!.lng) return bearing(points[k]!, points[k + 1]!)
    }
    for (let k = i; k > 0; k--) {
        if (points[k - 1]!.lat !== points[k]!.lat || points[k - 1]!.lng !== points[k]!.lng) return bearing(points[k - 1]!, points[k]!)
    }
    return 0
}

export function locate(points: ReplayPoint[], t: number, travelled: number[]) {
    const i = indexAt(points, t)
    const a = points[i]!
    const b = points[i + 1]
    if (!b || b.t <= a.t || b.t - a.t > GAP_MS || t <= a.t) {
        return { t, lat: a.lat, lng: a.lng, speed: a.speed, km: travelled[i]! / 1000, course: headingAt(points, i) }
    }
    const k = Math.min(1, (t - a.t) / (b.t - a.t))
    return {
        t,
        course: headingAt(points, i),
        km: (travelled[i]! + legLength(a, b) * k) / 1000,
        lat: a.lat + (b.lat - a.lat) * k,
        lng: a.lng + (b.lng - a.lng) * k,
        speed: a.speed + (b.speed - a.speed) * k,
    }
}

export function runningStats(points: ReplayPoint[]) {
    const max: number[] = []
    const moving: number[] = []
    let top = 0
    let movingMs = 0
    const moved = (a: ReplayPoint, b: ReplayPoint) => a.lat !== b.lat || a.lng !== b.lng
    points.forEach((p, i) => {
        if (i > 0) {
            const a = points[i - 1]!
            const dt = p.t - a.t
            if (moved(a, p)) {
                if (dt > 0 && dt <= GAP_MS) movingMs += dt
                top = Math.max(top, p.speed)
            }
        }
        max.push(top)
        moving.push(movingMs)
    })
    const stops: { from: number; to: number }[] = []
    let runStart: number | null = null
    let runLast = 0
    const close = () => {
        if (runStart != null && runLast - runStart >= STOP_MIN_MS) stops.push({ from: runStart, to: runLast })
        runStart = null
    }
    points.forEach((p, i) => {
        const prev = points[i - 1]
        if (prev && !moved(prev, p) && p.t - prev.t <= GAP_MS) {
            if (runStart == null) runStart = prev.t
            runLast = p.t
        } else close()
    })
    close()
    return { max, moving, stops }
}

export function durationLabel(ms: number, t: TFunction) {
    const minutes = Math.round(ms / 60000)
    const hours = Math.floor(minutes / 60)
    return hours
        ? t("monitoring_stats.hours_minutes", { h: hours, m: minutes % 60 })
        : t("monitoring_stats.minutes", { m: minutes })
}

export const stampParts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Tashkent",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
})

export function fullStamp(t: number) {
    const p = Object.fromEntries(stampParts.formatToParts(t).map((x) => [x.type, x.value]))
    return `${p.hour}:${p.minute}:${p.second}  ${p.day}.${p.month}.${p.year}`
}
