import { cn } from "@/lib/utils"
import { ColumnDef } from "@tanstack/react-table"
import { format, parseISO } from "date-fns"
import { useMemo } from "react"
import type { TFunction } from "i18next"
import { orderStatusMeta } from "../order-card"

export type StatsOrder = {
    id: string
    external_id: string
    vehicle: number | null
    truck_number: string | null
    from: string | null
    to: string | null
    status: number
    garage_status: number | null
    started_at: string | null
    spent_minutes: number | null
    status_minutes: Record<string, number>
    distance_km: number | null
}

export type StatsResponse = {
    available: boolean
    synced_at: string | null
    vehicles: { id: number; has_gps: boolean }[]
    orders: Omit<StatsOrder, "id">[]
}

const none = <span className="text-muted-foreground">—</span>

const STATUS_COLUMNS: { status: number; garage: number }[] = [
    { status: 50, garage: 1 },
    { status: 60, garage: 5 },
    { status: 70, garage: 5 },
    { status: 80, garage: 6 },
    { status: 90, garage: 7 },
]


function Truck({ value }: { value: string | null }) {
    return <span className="whitespace-nowrap font-mono text-sm font-bold tracking-wide">{value ?? "—"}</span>
}

export const useStatsColumns = (t: TFunction, duration: (value: number | null | undefined) => string) => {
    return useMemo<ColumnDef<StatsOrder>[]>(
        () => [
            {
                id: "started_at",
                accessorFn: (r) => r.started_at ?? "",
                header: t("monitoring_stats.date"),
                size: 95,
                cell: ({ row }) => (
                    <div className="whitespace-nowrap">
                        <div>{row.original.started_at ? format(parseISO(row.original.started_at), "dd/MM/yyyy") : "—"}</div>
                        <div className="font-mono text-xs text-muted-foreground">#{row.original.external_id}</div>
                    </div>
                ),
            },
            {
                id: "truck",
                accessorFn: (r) => r.truck_number ?? "",
                header: t("monitoring_stats.order"),
                size: 100,
                cell: ({ row }) => <Truck value={row.original.truck_number} />,
            },
            {
                id: "route",
                accessorFn: (r) => `${r.from ?? ""} ${r.to ?? ""}`,
                header: t("monitoring_stats.route"),
                size: 130,
                cell: ({ row }) =>
                    row.original.from && row.original.to ? (
                        <span>{`${row.original.from} → ${row.original.to}`}</span>
                    ) : (
                        <span className="text-muted-foreground">{t("monitoring_stats.unknown_route")}</span>
                    ),
            },
            {
                id: "current_status",
                accessorFn: (r) => r.status,
                header: t("monitoring_stats.current_status"),
                size: 95,
                cell: ({ row }) => {
                    const o = row.original
                    const meta = orderStatusMeta(o.garage_status)
                    return (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold leading-tight" style={{ color: meta.color }}>
                            <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: meta.color }} />
                            {t(`monitoring_stats.status_${o.status}`, { defaultValue: meta.labelKey ? t(meta.labelKey) : "—" })}
                        </span>
                    )
                },
            },
            ...STATUS_COLUMNS.map<ColumnDef<StatsOrder>>((col) => ({
                id: `status_${col.status}`,
                accessorFn: (r) => r.status_minutes[String(col.status)] ?? -1,
                size: 95,
                header: () => (
                    <span className="inline-flex items-center gap-1.5 leading-tight">
                        <span aria-hidden className="h-2 w-2 shrink-0 rounded-sm" style={{ backgroundColor: orderStatusMeta(col.garage).color }} />
                        {t(`monitoring_stats.status_${col.status}`)}
                    </span>
                ),
                cell: ({ row }) => {
                    const value = row.original.status_minutes[String(col.status)]
                    const current = row.original.status === col.status
                    if (value == null) return none
                    return (
                        <span className={cn("tabular-nums leading-tight", current && "font-semibold text-primary")}>
                            {duration(value)}
                        </span>
                    )
                },
            })),
            {
                id: "total",
                accessorFn: (r) => r.spent_minutes ?? -1,
                header: t("monitoring_stats.total_time"),
                size: 90,
                cell: ({ row }) => (
                    <span className="font-semibold tabular-nums leading-tight">{duration(row.original.spent_minutes)}</span>
                ),
            },
            {
                id: "distance",
                accessorFn: (r) => r.distance_km ?? -1,
                header: t("monitoring_stats.total_km"),
                size: 80,
                cell: ({ row }) =>
                    row.original.distance_km != null ? (
                        <span className="whitespace-nowrap font-semibold tabular-nums">{row.original.distance_km.toFixed(1)} {t("mon.units.km")}</span>
                    ) : (
                        none
                    ),
            },
        ],
        [t, duration],
    )
}
