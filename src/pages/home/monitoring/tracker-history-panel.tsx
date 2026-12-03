import { DatePickerWithRange } from "@/components/form/date-range-picker"
import Select from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { ArrowLeft } from "lucide-react"
import { type ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { STATUS_META, ROW_KIND_STATUS } from "./status/data"
import type { GpsLiveVehicle } from "./types"
import { clock, localKey, keyToDate, spanLabel, SPEED_STOPS, SPEED_LEGEND, ColorBy, COLOR_BY_OPTIONS } from "./tracker-history-utils"
import type { TrackerHistory } from "./tracker-history"

export type PanelProps = {
    history: TrackerHistory
    children?: ReactNode | undefined
}

export function ColorBySelect({ history, part }: { history: TrackerHistory; part: "header" | "legend" }) {
    const { t } = useTranslation()
    if (part === "header") {
        return (
            <div className="text-sm">
                <div className="w-full">
                    <Select
                        value={history.colorBy}
                        setValue={(value) => history.setColorBy(value as ColorBy)}
                        options={COLOR_BY_OPTIONS.map((o) => ({ value: o.value, label: t(o.labelKey) }))}
                        label={t("mon.history.line_color")}
                        className="h-10 text-xs"
                    />
                </div>
            </div>
        )
    }
    return (
        <div className="flex flex-col gap-1.5 text-sm">
            {history.colorBy === "trip" && (
                <div className="flex flex-col gap-1.5">
                    {history.tripStats.length === 0 && (
                        <span className="text-xs text-muted-foreground">{t("mon.history.no_trips")}</span>
                    )}
                    {[...history.tripStats.map((trip) => {
                        const kindStatus = trip.kind && trip.kind !== "reys" ? ROW_KIND_STATUS[trip.kind as keyof typeof ROW_KIND_STATUS] : null
                        const label = kindStatus != null ? t(STATUS_META[kindStatus]!.labelKey) : null
                        const route = trip.to && trip.to !== trip.from ? `${trip.from} – ${trip.to}` : trip.from ?? ""
                        return {
                            key: trip.key,
                            start: trip.start,
                            color: trip.color,
                            index: trip.index >= 0 ? String(trip.index + 1) : null,
                            from: label ? `${label}${route ? ` · ${route}` : ""}` : `${trip.externalId ? `${trip.externalId} · ` : ""}${trip.from ?? t("mon.trip")}`,
                            to: label ? "" : trip.to ?? "",
                            km: trip.visibleKm,
                            totalKm: trip.whole ? null : trip.km,
                            fuel: trip.whole ? trip.fuel ?? null : null,
                            ms: trip.visibleMs,
                            totalMs: trip.whole ? null : trip.end - trip.start,
                        }
                    })].sort((a, b) => a.start - b.start).map((row) => {
                        const selected = history.focus?.kind === "trip" && history.focus.key === row.key
                        return (
                            <button
                                type="button"
                                key={row.key}
                                onClick={() => history.setFocus(selected ? null : { kind: "trip", key: row.key })}
                                className={cn(
                                    "grid w-full grid-cols-[auto_minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-1.5 gap-y-0.5 rounded-md border border-muted-foreground/30 px-2.5 py-2 text-left transition hover:bg-accent/50",
                                    selected && "border-primary/60 bg-primary/5 ring-1 ring-primary/20",
                                    history.focus && !selected && "opacity-60",
                                )}
                            >
                                <span className="text-sm font-semibold text-muted-foreground">{row.index ? `${row.index}.` : "–"}</span>
                                <span className="col-span-3 flex min-w-0 items-center gap-2 text-sm font-medium">
                                    <span className="min-w-0 truncate">{row.to ? `${row.from} – ${row.to}` : row.from}</span>
                                    <span className="ml-auto h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: row.color }} />
                                </span>
                                <span />
                                <span
                                    className="truncate font-mono text-xs tabular-nums text-muted-foreground"
                                    title={row.totalKm ? `${t("mon.history.trip_total")}: ${row.totalKm.toFixed(1)} ${t("mon.units.km")} · ${spanLabel(row.totalMs ?? 0, t)}` : undefined}
                                >
                                    {row.km ? `${row.km.toFixed(1)} ${t("mon.units.km")}` : "—"}
                                    {row.fuel ? ` · ${row.fuel.toFixed(1)} m³` : ""}
                                </span>
                                <span className="text-center text-muted-foreground/30">|</span>
                                <span className="flex items-center justify-end gap-2 font-mono text-xs tabular-nums text-muted-foreground">
                                    {spanLabel(row.ms, t)}
                                </span>
                            </button>
                        )
                    })}
                </div>
            )}
            {history.bySpeed && (
                <div className="flex flex-col gap-1 px-1 pt-3">
                    <div className="h-1.5 rounded-full" style={{ background: SPEED_LEGEND }} />
                    <div className="flex justify-between font-mono text-[10px] text-muted-foreground">
                        <span>0–{SPEED_STOPS[0]![0]}</span>
                        <span>{SPEED_STOPS[1]![0]}</span>
                        <span>{SPEED_STOPS[2]![0]}+ {t("mon.units.kmh")}</span>
                    </div>
                </div>
            )}
        </div>
    )
}

export function TrackerHeader({ tracker, onBack }: { tracker: GpsLiveVehicle; onBack: () => void }) {
    const { t } = useTranslation()
    const online = tracker.status === "online"
    return (
        <div className="flex min-w-0 flex-1 items-center gap-2">
            <Button variant="outline" size="icon" className="h-8 w-8 shrink-0" onClick={onBack} aria-label={t("page.back_to_list")}>
                <ArrowLeft className="h-4 w-4" />
            </Button>
            <div className="min-w-0 flex-1">
                <div className="flex min-w-0 items-center gap-2">
                    <span className="truncate font-mono text-base font-bold tracking-wide">
                        {tracker.vehicle_number || tracker.tracker_name || tracker.imei}
                    </span>
                    <Badge
                        variant="outline"
                        className={cn("ml-auto shrink-0", online ? "border-emerald-500/40 text-emerald-500" : "text-muted-foreground")}
                    >
                        {online ? t("status.online") : t("status.offline")}
                    </Badge>
                </div>
                {tracker.driver_name && (
                    <p className="truncate text-sm font-medium text-muted-foreground">{tracker.driver_name}</p>
                )}
                <p className="truncate text-xs font-normal text-muted-foreground">
                    {tracker.last_update ? t("mon.history.last_signal", { time: clock(Date.parse(tracker.last_update)) }) : ""}
                    {tracker.speed != null ? `, ${Math.round(tracker.speed)} ${t("mon.units.kmh")}` : ""}
                </p>
            </div>
        </div>
    )
}

export function TrackerHistoryPanel({ history, children }: PanelProps) {
    const { t } = useTranslation()
    const { days, range } = history
    const rangeDays = range ? days.filter((d) => d.date >= range.from && d.date <= range.to) : []

    return (
        <div className="flex min-h-0 flex-1 flex-col gap-3">
            <div className="flex items-center gap-2">
                <div className="min-w-0 flex-1">
                    <DatePickerWithRange
                        dateFormat="dd.MM"
                        startFreshOnOpen
                        addButtonProps={{ className: "overflow-hidden px-3" }}
                        date={range ? { from: keyToDate(range.from), to: keyToDate(range.to) } : undefined}
                        setDate={(value) => {
                            if (!value?.from) return
                            history.setRange({
                                from: localKey(value.from),
                                to: localKey(value.to ?? value.from),
                            })
                        }}
                    />
                </div>
                <div className="w-24 shrink-0">
                    <ColorBySelect history={history} part="header" />
                </div>
            </div>

            <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto pr-1">
                <ColorBySelect history={history} part="legend" />
                {history.daysLoading && <p className="text-xs text-muted-foreground">{t("mon.history.loading")}</p>}
                {!history.daysLoading && days.length === 0 && (
                    <p className="text-xs text-muted-foreground">{t("mon.history.no_location")}</p>
                )}
                {!history.daysLoading && days.length > 0 && rangeDays.length === 0 && (
                    <p className="text-xs text-muted-foreground">{t("mon.history.no_movement")}</p>
                )}
                {history.colorBy === "day" && rangeDays.map((d) => {
                    return (
                        <button
                            type="button"
                            key={d.date}
                            onClick={() => history.setFocus(history.focusDay === d.date ? null : { kind: "day", key: d.date })}
                            className={cn(
                                "grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2.5 rounded-md border border-muted-foreground/30 px-3 py-2 text-left transition hover:bg-accent/50",
                                history.focusDay === d.date && "border-primary/60 bg-primary/5 ring-1 ring-primary/20",
                                history.focus && history.focusDay !== d.date && "opacity-60",
                            )}
                        >
                            <span className="whitespace-nowrap text-sm font-medium">{d.date.split("-").reverse().join(".")}</span>
                            <span className="inline-flex items-center gap-3 font-mono text-sm font-semibold tabular-nums">
                                {(history.dayKm[d.date] ?? d.distance_km).toFixed(1)} {t("mon.units.km")}
                                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: history.colors[d.date] }} />
                            </span>
                        </button>
                    )
                })}
                {children}
            </div>
        </div>
    )
}
