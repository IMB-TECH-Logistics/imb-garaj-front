import type { ColoredSegment, MapPoi, MapPoint } from "./route-map"
import type { ReplayStatus } from "./route-replay"
import { IDLE, STATUS_META } from "./status/data"
import { GAP_MS, STOP_FOCUS_STEP_MS, DAY_MS, OUTSIDE_TRIP_COLOR, Point, Stop, DayRange, dayKey, clock, dayParts, shortDuration, duration, metres, speedColor, splitKmByDay, summarize, ColorBy, groupTrips, Focus } from "./tracker-history-utils"

type Trips = ReturnType<typeof groupTrips>
type Tr = Parameters<typeof shortDuration>[1]

export function buildDayKm(track: Point[]) {
    const out: Record<string, number> = {}
    track.forEach((b, i) => {
        out[b.day] = out[b.day] ?? 0
        const a = track[i - 1]
        const dt = a ? b.t - a.t : 0
        if (!a || dt <= 0 || dt > GAP_MS || a.day !== b.day) return
        const d = metres(a, b)
        if ((d / dt) * 3600 < 180) out[b.day]! += d / 1000
    })
    return out
}

export function buildTripStats(trips: Trips, points: Point[], range: DayRange | null) {
    return trips.map((trip) => {
        const inTrip = points.filter((p) => p.t >= trip.start && p.t < trip.end)
        const km = trip.routeKm ?? (trip.kind && trip.kind !== "reys" ? 0 : summarize(inTrip).distance / 1000)
        const whole = !!range && dayKey(trip.start) >= range.from && dayKey(trip.end) <= range.to
        const dayKm = km ? splitKmByDay(inTrip, km, dayKey(trip.start), whole) : {}
        const visibleKm = whole ? km : Object.values(dayKm).reduce((sum, v) => sum + v, 0)
        const from = range ? Math.max(trip.start, Date.parse(`${range.from}T00:00:00+05:00`)) : trip.start
        const to = range ? Math.min(trip.end, Date.parse(`${range.to}T23:59:59+05:00`) + 1000) : trip.end
        return { ...trip, km, dayKm, whole, visibleKm, visibleMs: Math.max(0, to - from) }
        return { ...trip, km, dayKm, whole, visibleKm, visibleMs: Math.max(0, to - from) }
    })
}

type SegmentArgs = {
    drawPoints: Point[]
    bySpeed: boolean
    colors: Record<string, string>
    colorBy: ColorBy
    statusSegments: ReplayStatus[]
    trips: Trips
    inFocus: (t: number) => boolean
    focus: Focus | null
}

export function buildSegments({ drawPoints, bySpeed, colors, colorBy, statusSegments, trips, inFocus, focus }: SegmentArgs): ColoredSegment[] {
    const dim = (t: number) => (inFocus(t) ? 1 : 0.22)
    const idleColor = STATUS_META[IDLE]!.color
    const covering = <T extends { start: number; end: number }>(list: T[], t: number) =>
        list.find((x) => t >= x.start && t < x.end)
    const keyOf = (p: Point) => {
        if (colorBy === "status") {
            const seg = covering(statusSegments, p.t)
            return seg && STATUS_META[seg.status] ? `s${seg.status}` : "idle"
        }
        if (colorBy === "trip") {
            const trip = covering(trips, p.t)
            return trip ? trip.key : "idle"
        }
        return p.day
    }
    const colorOf = (key: string, p: Point) => {
        if (key === "idle") return colorBy === "trip" ? OUTSIDE_TRIP_COLOR : idleColor
        if (colorBy === "status") return STATUS_META[Number(key.slice(1))]!.color
        if (colorBy === "trip") return trips.find((x) => x.key === key)?.color ?? OUTSIDE_TRIP_COLOR
        return colors[p.day]!
    }
    const out: ColoredSegment[] = []
    let current: Point[] = []
    let currentKey = ""
    const flush = () => {
        if (current.length > 1) {
            if (bySpeed) {
                for (let i = 1; i < current.length; i++) {
                    const a = current[i - 1]!
                    const b = current[i]!
                    out.push({
                        points: [[a.lng, a.lat], [b.lng, b.lat]],
                        color: speedColor(Math.max(a.speed, b.speed)),
                        opacity: dim(b.t),
                        speeds: [a.speed, b.speed],
                        times: [a.t, b.t],
                    })
                }
            } else {
                out.push({
                    points: current.map((p) => [p.lng, p.lat] as MapPoint),
                    color: colorOf(currentKey.split("|")[0]!, current[current.length - 1]!),
                    opacity: dim(current[current.length - 1]!.t),
                    speeds: current.map((p) => p.speed),
                    times: current.map((p) => p.t),
                })
            }
        }
        current = []
    }
    drawPoints.forEach((p, i) => {
        if (focus && !inFocus(p.t)) {
            flush()
            currentKey = ""
            return
        }
        const previous = drawPoints[i - 1]
        const key = `${bySpeed ? "speed" : keyOf(p)}|${inFocus(p.t) ? 1 : 0}`
        if (previous && key !== currentKey && current.length > 0) {
            const last = current[current.length - 1]!
            flush()
            current.push(last)
        }
        currentKey = key
        current.push(p)
    })
    flush()
    return out
}

type StopArgs = {
    stopGroups: { lat: number; lng: number; stops: Stop[] }[]
    showStops: boolean
    focus: Focus | null
    focusDay: string | null
    inFocus: (t: number) => boolean
    seek: (t: number) => void
    tr: Tr
}

export function buildStopPois({ stopGroups, showStops, focus, focusDay, inFocus, seek, tr }: StopArgs): MapPoi[] {
    const stopInFocus = (x: Stop) => {
        for (let t = x.from; t < x.to; t += STOP_FOCUS_STEP_MS) if (inFocus(t)) return true
        return inFocus(x.to)
    }
    const dayStart = focusDay ? Date.parse(`${focusDay}T00:00:00+05:00`) : null
    const focusedSpan = (x: Stop) =>
        dayStart == null ? x.to - x.from : Math.max(0, Math.min(x.to, dayStart + DAY_MS) - Math.max(x.from, dayStart))
    const groupView = stopGroups.map((g) => {
        const focused = g.stops.filter(stopInFocus)
        const counted = focused.length ? focused : g.stops
        return {
            ...g,
            focused,
            total: counted.reduce((sum, x) => sum + (focused.length ? focusedSpan(x) : x.to - x.from), 0),
            count: counted.length,
        }
    })
    const longest = new Set(
        groupView
            .filter((g) => g.focused.length > 0 && g.total >= 30 * 60 * 1000)
            .sort((x, y) => y.total - x.total)
            .slice(0, 3),
    )
    const pois: MapPoi[] = showStops
        ? groupView.flatMap((g, i) => (focus && g.focused.length === 0 ? [] : [{
              id: `stop-${i}`,
              lat: g.lat,
              lng: g.lng,
              kind: "stop" as const,
              dimmed: g.focused.length === 0,
              label: shortDuration(g.total, tr),
              highlight: longest.has(g),
              onClick: () => seek((g.focused[0] ?? g.stops[0]!).from),
              title: g.stops
                  .map((x) => `${dayParts(dayKey(x.from), tr).name} ${clock(x.from)}–${clock(x.to)}, ${duration(x.to - x.from, tr)}`)
                  .join("\n"),
          }]))
        : []
    return pois
}
