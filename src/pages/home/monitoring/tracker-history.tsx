import { MONITORING_GPS_HISTORY, MONITORING_GPS_HISTORY_DAYS } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { useEffect, useMemo, useRef, useState, useCallback } from "react"
import { useTranslation } from "react-i18next"
import type { ColoredSegment, MapPoi, MapPoint } from "./route-map"
import { type ReplayStatus, useRouteReplay } from "./route-replay"
import { useRouteDraw } from "./route-draw"
import { IDLE, STATUS_META } from "./status/data"
import { findGaps, gapKey, useGapRoutes } from "./gap-routes"
import { useSearchParam } from "./use-monitoring-search"
import type { GpsDay, GpsPosition } from "./types"
import { GAP_MS, STOP_FOCUS_STEP_MS, DAY_MS, STOP_MERGE_M, OUTSIDE_TRIP_COLOR, distinctColor, Point, Stop, DayRange, LIVE_HISTORY_MS, dayKey, toPoint, clock, dayParts, shortDuration, duration, metres, speedColor, splitKmByDay, snapJitter, settleStops, summarize, ColorBy, DAY_RE, COLOR_BY_OPTIONS, groupTrips, Focus } from "./tracker-history-utils"

export { ColorBySelect, TrackerHeader, TrackerHistoryPanel } from "./tracker-history-panel"
export { COLOR_BY_OPTIONS } from "./tracker-history-utils"
export type { ColorBy, Focus } from "./tracker-history-utils"
export function useTrackerHistory(imei: string | null) {
    const { t: tr } = useTranslation()
    const days = useGet<GpsDay[]>(MONITORING_GPS_HISTORY_DAYS, {
        params: { imei },
        enabled: !!imei,
    })
    const [rangeParam, setRangeParam] = useSearchParam("hdays")
    const range = useMemo<DayRange | null>(() => {
        const [from, to] = (rangeParam ?? "").split("_")
        return DAY_RE.test(from ?? "") && DAY_RE.test(to ?? "") ? { from, to } : null
    }, [rangeParam])
    const setRange = useCallback((next: DayRange | null) => setRangeParam(next ? `${next.from}_${next.to}` : null), [setRangeParam])
    const [initialisedFor, setInitialisedFor] = useState<string | null>(() => (range ? imei : null))
    const [colorParam, setColorParam] = useSearchParam("hcolor")
    const colorBy: ColorBy = COLOR_BY_OPTIONS.some((o) => o.value === colorParam) ? (colorParam as ColorBy) : "day"
    const setColorBy = useCallback((next: ColorBy) => setColorParam(next === "day" ? null : next), [setColorParam])
    const [focus, setFocus] = useState<Focus | null>(null)
    const [reysParam, setReysParam] = useSearchParam("hreys")
    const selectFocus = useCallback(
        (next: Focus | null) => {
            setFocus(next)
            setReysParam(next?.kind === "trip" && /^o\d+$/.test(next.key) ? next.key.slice(1) : null)
        },
        [setReysParam],
    )
    const [pendingVehicle] = useSearchParam("gpsveh")
    const focusDay = focus?.kind === "day" ? focus.key : null
    const [statusSegments, setStatusSegments] = useState<ReplayStatus[]>([])
    const bySpeed = colorBy === "speed"
    const [showStops, setShowStops] = useState(true)

    useEffect(() => {
        if (imei && initialisedFor === null && range && (reysParam || pendingVehicle)) {
            setInitialisedFor(imei)
            return
        }
        if (imei && days.data?.length && initialisedFor !== imei) {
            const today = dayKey(Date.now())
            const initial = days.data.some((d) => d.date === today) ? today : days.data[0].date
            setRange({ from: initial, to: initial })
            setInitialisedFor(imei)
        }
        if (!imei && !pendingVehicle) {
            setRange(null)
            setInitialisedFor(null)
        }
    }, [imei, days.data, initialisedFor, range, reysParam, pendingVehicle])

    const trips = useMemo(() => groupTrips(statusSegments), [statusSegments])
    useEffect(() => {
        if (!reysParam || !imei) return
        const key = `o${reysParam}`
        if (trips.some((x) => x.key === key)) setFocus((f) => (f?.kind === "trip" && f.key === key ? f : { kind: "trip", key }))
    }, [reysParam, imei, trips])
    const focusTrip = focus?.kind === "trip" ? trips.find((x) => x.key === focus.key) : undefined
    const span = useMemo(() => {
        if (!range) return null
        const from = Math.min(Date.parse(`${range.from}T00:00:00+05:00`), focusTrip?.start ?? Infinity)
        const to = Math.max(Date.parse(`${range.to}T23:59:59+05:00`), focusTrip ? Math.min(focusTrip.end, Date.now()) : -Infinity)
        return { from, to }
    }, [range, focusTrip?.start, focusTrip?.end])

    const [replayActive, setReplayActive] = useState(false)
    const live = !!range && range.to >= dayKey(Date.now()) && !replayActive
    const positions = useGet<GpsPosition[]>(MONITORING_GPS_HISTORY, {
        params: {
            imei,
            from: span ? new Date(span.from).toISOString() : undefined,
            to: span ? new Date(span.to).toISOString() : undefined,
        },
        enabled: !!imei && !!range,
        options: {
            refetchInterval: live ? LIVE_HISTORY_MS : false,
            refetchIntervalInBackground: false,
        },
    })

    const colors = useMemo<Record<string, string>>(
        () => Object.fromEntries((days.data ?? []).map((d, i) => [d.date, distinctColor(i)])),
        [days.data],
    )

    const track = useMemo<Point[]>(
        () => settleStops(snapJitter((positions.data ?? []).map(toPoint).filter((p) => !!span && p.t >= span.from && p.t <= span.to))),
        [positions.data, span],
    )
    const points = useMemo<Point[]>(
        () => track.filter((p) => !!range && p.day >= range.from && p.day <= range.to),
        [track, range],
    )

    const summary = useMemo(() => summarize(points), [points])
    const dayKm = useMemo(() => {
        const out: Record<string, number> = {}
        track.forEach((b, i) => {
            out[b.day] = out[b.day] ?? 0
            const a = track[i - 1]
            const dt = a ? b.t - a.t : 0
            if (!a || dt <= 0 || dt > GAP_MS || a.day !== b.day) return
            const d = metres(a, b)
            if ((d / dt) * 3600 < 180) out[b.day] += d / 1000
        })
        return out
    }, [track])
    const trackSummary = useMemo(() => (track.length === points.length ? summary : summarize(track)), [track, points, summary])

    useEffect(() => {
        setFocus(null)
    }, [imei, range?.from, range?.to])

    useEffect(() => {
        setFocus((f) => (f?.kind === "status" ? f : null))
    }, [colorBy])

    const inFocus = useCallback(
        (t: number) => {
            if (!focus) return true
            if (focus.kind === "day") return dayKey(t) === focus.key
            if (focus.kind === "trip") {
                const trip = trips.find((x) => t >= x.start && t < x.end)
                if (focus.key.startsWith("gap:")) {
                    const [, from, to] = focus.key.split(":").map(Number)
                    return !trip && t >= from && t <= to
                }
                return focus.key === "idle" ? !trip : trip?.key === focus.key
            }
            const seg = statusSegments.find((x) => t >= x.start && t < x.end && STATUS_META[x.status])
            return focus.key === "idle" ? !seg : String(seg?.status) === focus.key
        },
        [focus, trips, statusSegments],
    )

    const replayPoints = useMemo(() => (focus ? track.filter((p) => inFocus(p.t)) : points), [track, points, focus, inFocus])
    const replay = useRouteReplay(replayPoints)
    useEffect(() => {
        setReplayActive(replay.active)
    }, [replay.active])

    const dim = (t: number) => (inFocus(t) ? 1 : 0.22)

    const tripStats = useMemo(
        () =>
            trips.map((trip) => {
                const inTrip = points.filter((p) => p.t >= trip.start && p.t < trip.end)
                const km = trip.routeKm ?? (trip.kind && trip.kind !== "reys" ? 0 : summarize(inTrip).distance / 1000)
                const whole = !!range && dayKey(trip.start) >= range.from && dayKey(trip.end) <= range.to
                const dayKm = km ? splitKmByDay(inTrip, km, dayKey(trip.start), whole) : {}
                const visibleKm = whole ? km : Object.values(dayKm).reduce((sum, v) => sum + v, 0)
                const from = range ? Math.max(trip.start, Date.parse(`${range.from}T00:00:00+05:00`)) : trip.start
                const to = range ? Math.min(trip.end, Date.parse(`${range.to}T23:59:59+05:00`) + 1000) : trip.end
                return { ...trip, km, dayKm, whole, visibleKm, visibleMs: Math.max(0, to - from) }
            }),
        [trips, points, range],
    )
    const gaps = useMemo(() => findGaps(track, GAP_MS), [track])
    const roads = useGapRoutes(gaps)
    const drawPoints = useMemo<Point[]>(() => {
        if (gaps.length === 0) return track
        const byEnd = new Map(gaps.map((g) => [g.to.t, g]))
        const out: Point[] = []
        for (const p of track) {
            const gap = byEnd.get(p.t)
            const road = (gap && roads?.get(gapKey(gap))) || []
            road.forEach(([lng, lat], i) => {
                const t = gap!.from.t + ((p.t - gap!.from.t) * (i + 1)) / (road.length + 1)
                out.push({ t, lat, lng, speed: 0, day: dayKey(t) })
            })
            out.push(p)
        }
        return out
    }, [track, gaps, roads])

    const segments = useMemo<ColoredSegment[]>(() => {
        const idleColor = STATUS_META[IDLE].color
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
            if (colorBy === "status") return STATUS_META[Number(key.slice(1))].color
            if (colorBy === "trip") return trips.find((x) => x.key === key)?.color ?? OUTSIDE_TRIP_COLOR
            return colors[p.day]
        }
        const out: ColoredSegment[] = []
        let current: Point[] = []
        let currentKey = ""
        const flush = () => {
            if (current.length > 1) {
                if (bySpeed) {
                    for (let i = 1; i < current.length; i++) {
                        const a = current[i - 1]
                        const b = current[i]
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
                        color: colorOf(currentKey.split("|")[0], current[current.length - 1]),
                        opacity: dim(current[current.length - 1].t),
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
                const last = current[current.length - 1]
                flush()
                current.push(last)
            }
            currentKey = key
            current.push(p)
        })
        flush()
        return out
    }, [drawPoints, bySpeed, colors, colorBy, statusSegments, trips, inFocus, focus])

    const drawnSegments = useRouteDraw(
        segments,
        `${imei}|${span?.from}|${span?.to}`,
        !!range && !positions.isFetching && track.length > 1,
        replay.active,
    )

    const bboxKey = `${imei}|${range?.from}|${range?.to}|${focus?.kind}:${focus?.key}`
    const framed = useRef<{ key: string; bbox: [number, number, number, number] } | null>(null)
    const bbox = useMemo<[number, number, number, number] | null>(() => {
        if (framed.current?.key === bboxKey) return framed.current.bbox
        const scope = focus ? track.filter((p) => inFocus(p.t)) : points
        if (scope.length === 0) return null
        const lngs = scope.map((p) => p.lng)
        const lats = scope.map((p) => p.lat)
        const next: [number, number, number, number] = [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)]
        framed.current = { key: bboxKey, bbox: next }
        return next
    }, [track, points, focus, inFocus, bboxKey])

    const stopGroups = useMemo(() => {
        const groups: { lat: number; lng: number; stops: Stop[] }[] = []
        for (const stop of trackSummary.stops) {
            const here = { lat: stop.lat, lng: stop.lng } as Point
            const group = groups.find((g) => metres({ lat: g.lat, lng: g.lng } as Point, here) <= STOP_MERGE_M)
            if (group) group.stops.push(stop)
            else groups.push({ lat: stop.lat, lng: stop.lng, stops: [stop] })
        }
        return groups
    }, [trackSummary.stops])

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
              onClick: () => replay.seek((g.focused[0] ?? g.stops[0]).from),
              title: g.stops
                  .map((x) => `${dayParts(dayKey(x.from), tr).name} ${clock(x.from)}–${clock(x.to)}, ${duration(x.to - x.from, tr)}`)
                  .join("\n"),
          }]))
        : []

    const visiblePoints = focus ? replayPoints : points
    const first = visiblePoints[0]
    const last = visiblePoints[visiblePoints.length - 1]

    return {
        days: days.data ?? [],
        dayKm,
        daysLoading: days.isLoading,
        loading: positions.isFetching,
        range,
        setRange,
        replay,
        colors,
        points,
        summary,
        bySpeed,
        colorBy,
        setColorBy,
        focus,
        setFocus: selectFocus,
        focusDay,
        inFocus,
        tripStats,
        setStatusSegments,
        live,
        trips,
        showStops,
        setShowStops,
        map: {
            segments: drawnSegments,
            bbox,
            points: first && last && visiblePoints.length > 1 ? ([[first.lng, first.lat], [last.lng, last.lat]] as MapPoint[]) : undefined,
            pois,
            arrows: focus ? focus.kind === "day" || focus.kind === "trip" : !!range && range.from === range.to,
        },
    }
}

export type TrackerHistory = ReturnType<typeof useTrackerHistory>
