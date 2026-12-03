import { cn } from "@/lib/utils"
import { type PointerEvent, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { ACTIVE_STATUSES, IDLE, STATUS_META } from "./status/data"
import { ReplayStatus, fullStamp } from "./route-replay-utils"
import type { RouteReplay } from "./route-replay"

export function spentLabel(ms: number) {
    const minutes = Math.max(0, Math.floor(ms / 60000))
    return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`
}

export function ReplayStatuses({
    replay,
    statuses,
    focusKey,
    onFocus,
}: {
    replay: RouteReplay
    statuses: ReplayStatus[]
    focusKey?: string | null | undefined
    onFocus?: ((key: string | null) => void) | undefined
}) {
    const { t: tr } = useTranslation()
    const { start, end, time, active } = replay
    const span = Math.max(1, end - start)
    const visible = statuses.filter((s) => s.end > start && s.start < end && STATUS_META[s.status])
    const barRef = useRef<HTMLDivElement>(null)
    const scrubbing = useRef(false)
    const [hoverAt, setHoverAt] = useState<number | null>(null)
    const timeFromEvent = (e: PointerEvent<HTMLDivElement>) => {
        const rect = barRef.current!.getBoundingClientRect()
        const k = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width))
        return start + k * span
    }
    const current = active ? visible.find((s) => time >= s.start && time < s.end) : undefined
    const pct = (t: number) => Math.min(100, Math.max(0, ((t - start) / span) * 100))
    const upto = active ? time : end
    const overlap = (s: ReplayStatus) => Math.max(0, Math.min(s.end, upto) - Math.max(s.start, start))
    const spent = (status: number) =>
        visible.filter((s) => s.status === status).reduce((sum, s) => sum + overlap(s), 0)
    const busy = visible.reduce((sum, s) => sum + overlap(s), 0)
    const idle = Math.max(0, upto - start - busy)
    return (
        <div className="flex flex-col gap-1.5 border-t px-1 pt-1.5">
            <div
                ref={barRef}
                className="relative h-3 cursor-pointer touch-none select-none"
                onPointerDown={(e) => {
                    scrubbing.current = true
                    e.currentTarget.setPointerCapture(e.pointerId)
                    replay.seek(timeFromEvent(e))
                }}
                onPointerMove={(e) => {
                    const t = timeFromEvent(e)
                    setHoverAt(t)
                    if (scrubbing.current) replay.seek(t)
                }}
                onPointerUp={() => {
                    scrubbing.current = false
                }}
                onPointerLeave={() => {
                    scrubbing.current = false
                    setHoverAt(null)
                }}
            >
            <div className="absolute inset-x-0 top-1/2 h-2.5 -translate-y-1/2 overflow-hidden rounded-full" style={{ background: STATUS_META[IDLE]!.color }}>
                {visible.map((s, i) => (
                    <span
                        key={i}
                        className="absolute inset-y-0"
                        style={{
                            left: `${pct(s.start)}%`,
                            width: `${Math.max(0.6, pct(s.end) - pct(s.start))}%`,
                            background: STATUS_META[s.status]!.color,
                        }}
                    />
                ))}
                {active && (
                    <span
                        className="absolute inset-y-0 right-0 bg-background/60"
                        style={{ left: `${pct(time)}%` }}
                    />
                )}
            </div>
            {active && (
                <span
                    className="pointer-events-none absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-foreground shadow-md"
                    style={{ left: `${pct(time)}%` }}
                />
            )}
            {hoverAt != null && (
                <span
                    className="pointer-events-none absolute top-full z-20 mt-1 -translate-x-1/2 whitespace-pre rounded bg-popover px-1.5 py-0.5 font-mono text-[11px] tabular-nums shadow-md ring-1 ring-border"
                    style={{ left: `${Math.min(94, Math.max(6, pct(hoverAt)))}%` }}
                >
                    {fullStamp(hoverAt)}
                </span>
            )}
            </div>
            {visible.length > 0 && (
            <div className="flex flex-wrap justify-between gap-1">
                <button
                    type="button"
                    onClick={() => onFocus?.(focusKey === "idle" ? null : "idle")}
                    className={cn(
                        "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] transition hover:bg-accent hover:text-foreground",
                        focusKey === "idle"
                            ? "bg-primary/15 font-semibold text-foreground ring-1 ring-primary/50"
                            : active && !current
                              ? "bg-foreground/10 font-semibold text-foreground"
                              : "text-muted-foreground",
                        focusKey && focusKey !== "idle" && "opacity-50",
                    )}
                >
                    <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ background: STATUS_META[IDLE]!.color }} />
                    {tr(STATUS_META[IDLE]!.labelKey)}
                    <span className="font-mono tabular-nums">{spentLabel(idle)}</span>
                </button>
                {ACTIVE_STATUSES.map((status) => {
                    const meta = STATUS_META[status]!
                    const first = visible.find((s) => s.status === status)
                    const on = current?.status === status
                    const key = String(status)
                    const selected = focusKey === key
                    return (
                        <button
                            key={status}
                            type="button"
                            disabled={!first}
                            onClick={() => onFocus?.(selected ? null : key)}
                            className={cn(
                                "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] transition",
                                selected
                                    ? "bg-primary/15 font-semibold text-foreground ring-1 ring-primary/50"
                                    : on
                                      ? "bg-foreground/10 font-semibold text-foreground"
                                      : first
                                        ? "text-muted-foreground hover:bg-accent hover:text-foreground"
                                        : "text-muted-foreground/40",
                                focusKey && !selected && "opacity-50",
                            )}
                        >
                            <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ background: meta.color }} />
                            {tr(meta.labelKey)}
                            <span className="font-mono tabular-nums">{spentLabel(spent(status))}</span>
                        </button>
                    )
                })}
            </div>
            )}
        </div>
    )
}
