import { DataTable } from "@/components/ui/datatable"
import { MONITORING_LOGISTICS_STATS } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { useSearch } from "@tanstack/react-router"
import { endOfMonth, format, startOfMonth } from "date-fns"
import { useCallback, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { StatsFilterBar } from "./stats-filter-bar"
import { useStatsColumns, type StatsResponse } from "./stats-columns"

export default function StatsView() {
    const { t } = useTranslation()
    const duration = useCallback(
        (value: number | null | undefined) => {
            if (value == null) return "—"
            const total = Math.round(value)
            if (total < 1) return t("monitoring_stats.less_minute")
            const h = Math.floor(total / 60)
            return h ? t("monitoring_stats.hours_minutes", { h, m: total % 60 }) : t("monitoring_stats.minutes", { m: total })
        },
        [t],
    )
    const search = useSearch({ strict: false }) as Record<string, string>
    const q = (search.q ?? "").trim().toLowerCase()
    const today = new Date()
    const from = search.from_date ? new Date(search.from_date) : startOfMonth(today)
    const to = search.to_date ? new Date(search.to_date) : endOfMonth(today)
    const [selected, setSelected] = useState<number[]>([])

    const { data, isLoading } = useGet<StatsResponse>(MONITORING_LOGISTICS_STATS, {
        params: { from_date: format(from, "yyyy-MM-dd"), to_date: format(to, "yyyy-MM-dd") },
        options: { staleTime: 60 * 1000 },
    })

    const allOrders = useMemo(() => {
        const withGps = new Set((data?.vehicles ?? []).filter((v) => v.has_gps).map((v) => v.id))
        const hasGps = (vehicle: number | null) => (vehicle != null && withGps.has(vehicle) ? 0 : 1)
        return (data?.orders ?? [])
            .map((o) => ({ ...o, id: o.external_id }))
            .sort((a, b) => hasGps(a.vehicle) - hasGps(b.vehicle))
    }, [data])
    const trucks = useMemo(() => {
        const seen = new Map<number, string>()
        for (const o of allOrders) {
            if (o.vehicle != null && !seen.has(o.vehicle)) seen.set(o.vehicle, o.truck_number ?? "—")
        }
        const withGps = new Set((data?.vehicles ?? []).filter((v) => v.has_gps).map((v) => v.id))
        const rank = (id: number) => (withGps.has(id) ? 0 : 1)
        return [...seen]
            .map(([id, truck_number]) => ({ id, truck_number }))
            .sort((a, b) => rank(a.id) - rank(b.id) || a.truck_number.localeCompare(b.truck_number))
    }, [allOrders, data])
    const orders = allOrders.filter(
        (o) =>
            (!selected.length || (o.vehicle != null && selected.includes(o.vehicle))) &&
            (!q || (o.truck_number ?? "").toLowerCase().includes(q) || o.external_id.toLowerCase().includes(q)),
    )

    const toggle = (id: number) =>
        setSelected((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))

    const orderColumns = useStatsColumns(t, duration)

    if (data && !data.available) {
        return <p className="py-10 text-center text-sm text-muted-foreground">{t("monitoring_stats.not_linked")}</p>
    }

    return (
        <div className="flex flex-col gap-4">
            <StatsFilterBar
                t={t}
                selected={selected}
                trucks={trucks}
                isLoading={isLoading}
                ordersCount={orders.length}
                syncedAt={data?.synced_at}
                onToggle={toggle}
                onClear={() => setSelected([])}
            />

            <DataTable
                columns={orderColumns}
                data={orders}
                loading={isLoading}
                numeration
            />
        </div>
    )
}
