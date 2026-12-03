import type { TFunction } from "i18next"
import { type ReplayStatus } from "./route-replay"
import { STATUS_META, ROW_KIND_STATUS } from "./status/data"
import type { GpsPosition } from "./types"

export const TZ = "Asia/Tashkent"
export const TZ_OFFSET_MS = 5 * 3600 * 1000
export const GAP_MS = 15 * 60 * 1000
export const STOP_MIN_MS = 20 * 60 * 1000
export const JITTER_M = 50
export const STOP_RADIUS_M = 100
export const STOP_FOCUS_STEP_MS = 15 * 60 * 1000
export const DAY_MS = 24 * 60 * 60 * 1000
export const STOP_MERGE_M = 100
export const MAX_REAL_SPEED = 150
export const OUTSIDE_TRIP_COLOR = "#ff00d4"
export const DISTINCT_COLORS = [
    "#3b82f6", "#ef4444", "#22c55e", "#f59e0b", "#a855f7", "#ec4899",
    "#14b8a6", "#f97316", "#84cc16", "#6366f1", "#eab308", "#06b6d4",
]

export const hslToHex = (h: number, s: number, l: number) => {
    const a = s * Math.min(l, 1 - l)
    const f = (n: number) => {
        const k = (n + h / 30) % 12
        return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, "0")
    }
    return `#${f(0)}${f(8)}${f(4)}`
}

export const distinctColor = (index: number) =>
    index < DISTINCT_COLORS.length ? DISTINCT_COLORS[index] : hslToHex((index * 137.508) % 360, 0.7, 0.55)

export type Point = { t: number; lat: number; lng: number; speed: number; day: string }
export type Stop = { from: number; to: number; lat: number; lng: number }
export type DayRange = { from: string; to: string }

export const timeFormat = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit" })

export const LIVE_HISTORY_MS = 30_000
export const dayKey = (ms: number) => new Date(ms + TZ_OFFSET_MS).toISOString().slice(0, 10)

export function toPoint(p: GpsPosition): Point {
    const t = Date.parse(p.fix_time)
    return { t, lat: p.latitude, lng: p.longitude, speed: p.speed ?? 0, day: dayKey(t) }
}

export const clock = (ms: number) => timeFormat.format(ms)

export const localKey = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`

export const keyToDate = (key: string) => {
    const [y, m, d] = key.split("-").map(Number)
    return new Date(y, m - 1, d)
}

export function dayParts(key: string, t: TFunction) {
    const d = new Date(`${key}T00:00:00Z`)
    return { name: `${d.getUTCDate()} ${t(`mon.months.${d.getUTCMonth()}`)}` }
}

export function spanLabel(ms: number, t: TFunction) {
    const minutes = Math.round(ms / 60000)
    const days = Math.floor(minutes / 1440)
    const hours = Math.floor((minutes % 1440) / 60)
    if (days) return t("mon.duration.dh_short", { d: days, h: hours })
    return hours
        ? t("mon.duration.hm_short", { h: hours, m: minutes % 60 })
        : t("mon.duration.m_short", { m: minutes % 60 })
}

export function shortDuration(ms: number, t: TFunction) {
    const minutes = Math.round(ms / 60000)
    const hours = Math.floor(minutes / 60)
    return hours
        ? t("mon.duration.hm_short", { h: hours, m: minutes % 60 })
        : t("mon.duration.m_short", { m: minutes })
}

export function duration(ms: number, t: TFunction) {
    const minutes = Math.round(ms / 60000)
    const hours = Math.floor(minutes / 60)
    return hours
        ? t("monitoring_stats.hours_minutes", { h: hours, m: minutes % 60 })
        : t("monitoring_stats.minutes", { m: minutes })
}

export function metres(a: Point, b: Point) {
    const r = Math.PI / 180
    const h =
        Math.sin(((b.lat - a.lat) * r) / 2) ** 2 +
        Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2
    return 2 * 6371000 * Math.asin(Math.sqrt(h))
}

export const SPEED_STOPS: [number, [number, number, number]][] = [
    [55, [16, 185, 129]],
    [70, [250, 204, 21]],
    [85, [239, 68, 68]],
]

export function speedColor(speed: number) {
    const [first] = SPEED_STOPS
    if (speed <= first[0]) return `rgb(${first[1].join(",")})`
    for (let i = 1; i < SPEED_STOPS.length; i++) {
        const [toSpeed, to] = SPEED_STOPS[i]
        if (speed <= toSpeed) {
            const [fromSpeed, from] = SPEED_STOPS[i - 1]
            const k = (speed - fromSpeed) / (toSpeed - fromSpeed)
            return `rgb(${from.map((c, j) => Math.round(c + (to[j] - c) * k)).join(",")})`
        }
    }
    return `rgb(${SPEED_STOPS[SPEED_STOPS.length - 1][1].join(",")})`
}

export const SPEED_LEGEND = `linear-gradient(to right, ${SPEED_STOPS.map(([, c], i) => `rgb(${c.join(",")}) ${(i / (SPEED_STOPS.length - 1)) * 100}%`).join(", ")})`

export function splitKmByDay(points: Point[], km: number, fallbackDay: string, whole: boolean) {
    const metresByDay: Record<string, number> = {}
    let total = 0
    for (let i = 1; i < points.length; i++) {
        const a = points[i - 1]
        const b = points[i]
        const dt = b.t - a.t
        if (dt <= 0 || dt > GAP_MS) continue
        const d = metres(a, b)
        if ((d / dt) * 3600 >= 180) continue
        metresByDay[b.day] = (metresByDay[b.day] ?? 0) + d
        total += d
    }
    if (total === 0) return whole ? { [fallbackDay]: km } : {}
    const perMetre = whole ? km / total : 1 / 1000
    return Object.fromEntries(Object.entries(metresByDay).map(([day, d]) => [day, d * perMetre]))
}

export function snapJitter(points: Point[]): Point[] {
    let anchor: Point | null = null
    return points.map((p) => {
        if (anchor && metres(anchor, p) < JITTER_M) return { ...p, lat: anchor.lat, lng: anchor.lng }
        anchor = p
        return p
    })
}

export type StopRun = { from: number; to: number; centre: Point; count: number }

export function findStops(points: Point[]): Stop[] {
    const stops: Stop[] = []
    let run: StopRun | null = null
    const close = () => {
        if (run && run.to - run.from >= STOP_MIN_MS) {
            stops.push({ from: run.from, to: run.to, lat: run.centre.lat, lng: run.centre.lng })
        }
    }
    for (const p of points) {
        if (run && p.t - run.to <= GAP_MS && metres(run.centre, p) <= STOP_RADIUS_M) {
            const count: number = run.count + 1
            const centre: Point = {
                ...run.centre,
                lat: run.centre.lat + (p.lat - run.centre.lat) / count,
                lng: run.centre.lng + (p.lng - run.centre.lng) / count,
            }
            run = { from: run.from, to: p.t, centre, count }
            continue
        }
        close()
        run = { from: p.t, to: p.t, centre: p, count: 1 }
    }
    close()
    return stops
}

export function settleStops(points: Point[]): Point[] {
    const stops = findStops(points)
    if (stops.length === 0) return points
    let i = 0
    return points.map((p) => {
        while (i < stops.length && stops[i].to < p.t) i++
        const stop = stops[i]
        return stop && p.t >= stop.from ? { ...p, lat: stop.lat, lng: stop.lng } : p
    })
}

export const moved = (a: Point, b: Point) => a.lat !== b.lat || a.lng !== b.lng

export function summarize(points: Point[]) {
    let distance = 0
    let moving = 0
    for (let i = 1; i < points.length; i++) {
        const a = points[i - 1]
        const b = points[i]
        const dt = b.t - a.t
        if (dt > GAP_MS) continue
        const d = metres(a, b)
        if (dt > 0 && (d / dt) * 3600 < 180) distance += d
        if (d > 0) moving += dt
    }
    const stops = findStops(points)

    return {
        distance,
        moving,
        stops,
        maxSpeed: points.reduce(
            (max, p, i) => (i > 0 && moved(points[i - 1], p) && p.speed <= MAX_REAL_SPEED ? Math.max(max, p.speed) : max),
            0,
        ),
    }
}

export type ColorBy = "day" | "trip" | "status" | "speed"

export const DAY_RE = /^\d{4}-\d{2}-\d{2}$/

export const COLOR_BY_OPTIONS: { value: ColorBy; labelKey: string }[] = [
    { value: "day", labelKey: "mon.color_by.day" },
    { value: "trip", labelKey: "mon.color_by.trip" },
    { value: "speed", labelKey: "mon.color_by.speed" },
]


export type TripSpan = { key: string; start: number; end: number; color: string; index: number; from?: string | null; to?: string | null; routeKm?: number | null; kind?: string | null; fuel?: number | null; externalId?: string | null }

export const STAGE_ORDER: Record<number, number> = { 0: 0, 1: 1, 5: 2, 6: 3, 7: 4 }

export function groupTrips(statuses: ReplayStatus[]): TripSpan[] {
    const sorted = [...statuses].sort((a, b) => a.start - b.start)
    const trips: TripSpan[] = []
    const byOrder = new Map<number, TripSpan>()
    let previous: ReplayStatus | null = null
    const byRow = new Map<string, TripSpan>()
    for (const seg of sorted) {
        if (seg.rowKey) {
            const row = byRow.get(seg.rowKey)
            if (row) {
                row.start = Math.min(row.start, seg.start)
                row.end = Math.max(row.end, seg.end)
            } else {
                const span: TripSpan = {
                    key: seg.rowKey,
                    start: seg.start,
                    end: seg.end,
                    color: "",
                    index: 0,
                    from: seg.from ?? null,
                    to: seg.to ?? null,
                    routeKm: seg.routeKm ?? null,
                    kind: seg.kind ?? null,
                    fuel: seg.fuel ?? null,
                    externalId: seg.externalId ?? null,
                }
                trips.push(span)
                byRow.set(seg.rowKey, span)
            }
            continue
        }
        const own = seg.order != null ? byOrder.get(seg.order) : undefined
        const last = trips[trips.length - 1]
        const continues =
            !own &&
            seg.order == null &&
            last &&
            previous &&
            previous.order == null &&
            seg.start - previous.end <= 60 * 1000 &&
            (STAGE_ORDER[seg.status] ?? 0) >= (STAGE_ORDER[previous.status] ?? 0)
        const target = own ?? (continues ? last : undefined)
        if (target) {
            target.start = Math.min(target.start, seg.start)
            target.end = Math.max(target.end, seg.end)
            target.routeKm = target.routeKm ?? seg.routeKm ?? null
        } else {
            const span: TripSpan = {
                key: seg.order != null ? `o${seg.order}` : `r${trips.length}`,
                start: seg.start,
                end: seg.end,
                color: "",
                index: 0,
                from: seg.from ?? null,
                to: seg.to ?? null,
                routeKm: seg.routeKm ?? null,
            }
            trips.push(span)
            if (seg.order != null) byOrder.set(seg.order, span)
        }
        previous = seg
    }
    trips.sort((a, b) => a.start - b.start)
    let reysIndex = 0
    trips.forEach((trip) => {
        if (trip.kind && trip.kind !== "reys") {
            trip.index = -1
            trip.color = STATUS_META[ROW_KIND_STATUS[trip.kind as keyof typeof ROW_KIND_STATUS]]?.color ?? OUTSIDE_TRIP_COLOR
            return
        }
        trip.index = reysIndex
        trip.color = distinctColor(reysIndex)
        reysIndex += 1
    })
    return trips
}

export type Focus = { kind: "day" | "trip" | "status"; key: string }
