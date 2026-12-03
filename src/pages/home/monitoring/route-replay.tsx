import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { Pause, Play } from "lucide-react"
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { ReplayPoint, ReplayStatus, RATE, GAP_MS, STOP_MIN_MS, indexAt, cumulative, locate, runningStats, durationLabel, fullStamp } from "./route-replay-utils"
import { ReplayStatuses } from "./route-replay-statuses"

export { RouteReplayPanel } from "./route-replay-panel"
export type { ReplayPoint, ReplayStatus } from "./route-replay-utils"
export function useRouteReplay(points: ReplayPoint[]) {
    const start = points[0]?.t ?? 0
    const end = points[points.length - 1]?.t ?? 0
    const [active, setActive] = useState(false)
    const [playing, setPlaying] = useState(false)
    const [time, setTime] = useState(start)
    const timeRef = useRef(start)
    const pointsRef = useRef(points)
    pointsRef.current = points
    const travelled = useMemo(() => cumulative(points), [points])
    const stats = useMemo(() => runningStats(points), [points])

    useEffect(() => {
        setActive(false)
        setPlaying(false)
        setTime(start)
        timeRef.current = start
    }, [start, end])

    useEffect(() => {
        if (!playing) return
        let frame = 0
        let last = performance.now()
        const tick = (now: number) => {
            const list = pointsRef.current
            let next = Math.min(end, timeRef.current + (now - last) * RATE)
            last = now
            const i = indexAt(list, next)
            const after = list[i + 1]
            if (after && after.t - list[i]!.t > GAP_MS) next = Math.max(next, after.t)
            timeRef.current = next
            setTime(next)
            if (next >= end) {
                setPlaying(false)
                return
            }
            frame = requestAnimationFrame(tick)
        }
        frame = requestAnimationFrame(tick)
        return () => cancelAnimationFrame(frame)
    }, [playing, end])

    const seek = (t: number) => {
        const clamped = Math.min(end, Math.max(start, t))
        timeRef.current = clamped
        setTime(clamped)
        setActive(true)
    }

    const toggle = () => {
        if (points.length < 2) return
        if (!playing && timeRef.current >= end) seek(start)
        setActive(true)
        setPlaying((p) => !p)
    }

    const stop = () => {
        setPlaying(false)
        setActive(false)
        timeRef.current = start
        setTime(start)
    }

    const position = active && points.length > 0 ? locate(points, time, travelled) : null
    const at = active ? time : end
    const i = points.length ? indexAt(points, at) : 0
    const totals = points.length
        ? {
              km: (position ?? locate(points, end, travelled)).km,
              max: Math.max(stats.max[i] ?? 0, position?.speed ?? 0),
              moving: stats.moving[i] ?? 0,
              stopped: stats.stops
                  .filter((r) => r.from + STOP_MIN_MS <= at)
                  .reduce((sum, r) => sum + Math.max(0, Math.min(r.to, at) - r.from), 0),
          }
        : { km: 0, max: 0, moving: 0, stopped: 0 }

    return { points, start, end, time, playing, active, position, totals, seek, toggle, stop }
}

export type RouteReplay = ReturnType<typeof useRouteReplay>

function ReplayStat({ label, value }: { label: string; value: string }) {
    return (
        <span className="whitespace-nowrap">
            <span className="text-xs text-muted-foreground">{label}: </span>
            <span className="font-mono font-semibold">{value}</span>
        </span>
    )
}

export function ReplayMapControl({
    replay,
    statuses = [],
    focusKey,
    onFocus,
    leading,
    className,
}: {
    replay: RouteReplay
    statuses?: ReplayStatus[] | undefined
    focusKey?: string | null | undefined
    onFocus?: ((key: string | null) => void) | undefined
    leading?: ReactNode | undefined
    className?: string | undefined
}) {
    const { t } = useTranslation()
    const { points, start, time, playing, active, position, totals } = replay
    if (points.length < 2) return null
    return (
        <div
            className={cn(
                "flex flex-col gap-1.5 rounded-lg border bg-background/95 p-1.5 shadow-md backdrop-blur",
                className,
            )}
        >
            <div className="flex items-center gap-2">
            {leading}
            <Button
                size="icon"
                variant={playing ? "secondary" : "default"}
                className="h-8 w-8 shrink-0"
                onClick={replay.toggle}
                aria-label={playing ? t("mon.replay.pause") : t("mon.replay.play")}
            >
                {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </Button>
            <div className="min-w-0 flex-1 leading-tight">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-sm tabular-nums">
                    <span className="whitespace-pre font-mono font-semibold">{fullStamp(active ? time : start)}</span>
                    <span className="ml-auto flex flex-wrap items-baseline justify-end gap-x-3 gap-y-0.5 pr-2">
                        {position && <ReplayStat label={t("mon.replay.speed")} value={`${Math.round(position.speed)} ${t("mon.units.kmh")}`} />}
                        <ReplayStat label={t("mon.replay.distance")} value={`${totals.km.toFixed(1)} ${t("mon.units.km")}`} />
                        <ReplayStat label={t("mon.replay.max_speed")} value={`${Math.round(totals.max)} ${t("mon.units.kmh")}`} />
                        <ReplayStat label={t("mon.replay.moving")} value={durationLabel(totals.moving, t)} />
                        <ReplayStat label={t("mon.replay.stops")} value={durationLabel(totals.stopped, t)} />
                    </span>
                </div>
            </div>
            </div>
            <ReplayStatuses replay={replay} statuses={statuses} focusKey={focusKey} onFocus={onFocus} />
        </div>
    )
}
