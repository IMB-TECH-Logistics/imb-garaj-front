import { type PointerEvent, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { ReplayPoint, CHART_W, CHART_H, PAD_TOP, BUCKETS, clockFormat, secondsFormat, dateClockFormat, indexAt } from "./route-replay-utils"
import type { RouteReplay } from "./route-replay"

export function buildSeries(points: ReplayPoint[], start: number, end: number) {
    const span = Math.max(1, end - start)
    const buckets: (number | null)[] = Array.from({ length: BUCKETS }, () => null)
    for (const p of points) {
        const b = Math.min(BUCKETS - 1, Math.floor(((p.t - start) / span) * BUCKETS))
        buckets[b] = Math.max(buckets[b] ?? 0, p.speed)
    }
    const max = Math.max(10, ...buckets.map((v) => v ?? 0))
    const top = Math.ceil(max / 10) * 10
    const x = (i: number) => ((i + 0.5) / BUCKETS) * CHART_W
    const y = (v: number) => PAD_TOP + (1 - v / top) * (CHART_H - PAD_TOP)
    const runs: { x: number; y: number }[][] = []
    let run: { x: number; y: number }[] = []
    buckets.forEach((v, i) => {
        if (v == null) {
            if (run.length) runs.push(run)
            run = []
            return
        }
        run.push({ x: x(i), y: y(v) })
    })
    if (run.length) runs.push(run)
    const line = runs.map((r) => r.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join("")).join("")
    const area = runs
        .map((r) =>
            r.length > 1
                ? `M${r[0]!.x.toFixed(1)},${CHART_H}` +
                  r.map((p) => `L${p.x.toFixed(1)},${p.y.toFixed(1)}`).join("") +
                  `L${r[r.length - 1]!.x.toFixed(1)},${CHART_H}Z`
                : "",
        )
        .join("")
    return { line, area, top }
}

export function RouteReplayPanel({ replay }: { replay: RouteReplay }) {
    const { t } = useTranslation()
    const { points, start, end, time, active, position } = replay
    const svgRef = useRef<SVGSVGElement>(null)
    const [hover, setHover] = useState<number | null>(null)
    const dragging = useRef(false)
    const series = useMemo(() => buildSeries(points, start, end), [points, start, end])

    if (points.length < 2) return null

    const span = Math.max(1, end - start)
    const toX = (t: number) => ((t - start) / span) * 100
    const timeAt = (e: PointerEvent<SVGSVGElement>) => {
        const rect = svgRef.current!.getBoundingClientRect()
        const k = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width))
        return start + k * span
    }
    const hovered = hover != null ? { t: hover, speed: points[indexAt(points, hover)]!.speed } : null
    const progress = active ? toX(time) : null

    return (
        <section className="flex flex-col gap-2 rounded-lg border p-3" aria-label={t("mon.replay.speed_chart")}>
            <div className="flex min-w-0 items-baseline justify-between gap-2">
                <span className="shrink-0 whitespace-nowrap text-sm font-semibold">{t("mon.replay.speed_chart")}</span>
                {position && (
                    <span className="min-w-0 truncate font-mono text-[11px] tabular-nums text-muted-foreground">
                        {secondsFormat.format(position.t)} · {Math.round(position.speed)} {t("mon.units.kmh")} · {position.km.toFixed(1)} {t("mon.units.km")}
                    </span>
                )}
            </div>

            <div className="relative">
                <div className="mb-0.5 flex justify-between text-[10px] text-muted-foreground">
                    <span>{t("mon.replay.speed_unit")}</span>
                    <span className="font-mono tabular-nums">{t("mon.replay.max_short")} {series.top}</span>
                </div>
                <svg
                    ref={svgRef}
                    viewBox={`0 0 ${CHART_W} ${CHART_H}`}
                    preserveAspectRatio="none"
                    className="block h-24 w-full cursor-pointer touch-none select-none"
                    onPointerDown={(e) => {
                        dragging.current = true
                        e.currentTarget.setPointerCapture(e.pointerId)
                        replay.seek(timeAt(e))
                    }}
                    onPointerMove={(e) => {
                        const t = timeAt(e)
                        setHover(t)
                        if (dragging.current) replay.seek(t)
                    }}
                    onPointerUp={() => {
                        dragging.current = false
                    }}
                    onPointerLeave={() => {
                        dragging.current = false
                        setHover(null)
                    }}
                >
                    <line x1={0} x2={CHART_W} y1={CHART_H - 0.5} y2={CHART_H - 0.5} className="stroke-border" strokeWidth={1} vectorEffect="non-scaling-stroke" />
                    <line x1={0} x2={CHART_W} y1={PAD_TOP} y2={PAD_TOP} className="stroke-border" strokeWidth={1} strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
                    <path d={series.area} className="fill-primary/15" />
                    <path d={series.line} fill="none" className="stroke-primary" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                    {hover != null && (
                        <line
                            x1={(toX(hover) / 100) * CHART_W}
                            x2={(toX(hover) / 100) * CHART_W}
                            y1={0}
                            y2={CHART_H}
                            className="stroke-muted-foreground"
                            strokeWidth={1}
                            strokeDasharray="2 2"
                            vectorEffect="non-scaling-stroke"
                        />
                    )}
                    {progress != null && (
                        <line
                            x1={(progress / 100) * CHART_W}
                            x2={(progress / 100) * CHART_W}
                            y1={0}
                            y2={CHART_H}
                            className="stroke-foreground"
                            strokeWidth={2}
                            vectorEffect="non-scaling-stroke"
                        />
                    )}
                </svg>
                {hovered && (
                    <div
                        className="pointer-events-none absolute top-4 z-10 -translate-x-1/2 whitespace-nowrap rounded-md border bg-popover px-2 py-1 text-[11px] shadow-md"
                        style={{ left: `${Math.min(88, Math.max(12, toX(hovered.t)))}%` }}
                    >
                        <span className="font-mono font-semibold tabular-nums text-foreground">{Math.round(hovered.speed)} {t("mon.units.kmh")}</span>
                        <span className="ml-1.5 font-mono tabular-nums text-muted-foreground">{clockFormat.format(hovered.t)}</span>
                    </div>
                )}
                <div className="mt-0.5 flex justify-between font-mono text-[10px] tabular-nums text-muted-foreground">
                    <span>{dateClockFormat.format(start)}</span>
                    <span>{dateClockFormat.format(end)}</span>
                </div>
            </div>
        </section>
    )
}
