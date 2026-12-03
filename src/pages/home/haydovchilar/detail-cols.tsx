import { Badge } from "@/components/ui/badge"
import { formatMoney } from "@/lib/format-money"
import { ColumnDef } from "@tanstack/react-table"
import { useMemo } from "react"
import { useTranslation } from "react-i18next"
import { DriverTripRow, num, formatMoneyText, formatDate, statusBadge } from "./detail-types"

export const useAylanmaCols = () => {
    const { t } = useTranslation()
    return useMemo<ColumnDef<DriverTripRow>[]>(
        () => [
            {
                header: t("page.turnover_detail"),
                id: "trip_range",
                cell: ({ row }) => {
                    const s = row.original.start
                    const e = row.original.end
                    if (!s && !e)
                        return <span className="text-muted-foreground">—</span>
                    return (
                        <span className="whitespace-nowrap tabular-nums">
                            {formatDate(s)} → {formatDate(e)}
                        </span>
                    )
                },
            },
            {
                header: t("form.direction"),
                id: "route",
                cell: ({ row }) => (
                    <span className="block break-words">
                        {row.original.loading || "—"} →{" "}
                        {row.original.unloading || "—"}
                    </span>
                ),
            },
            {
                header: t("table.auto_short"),
                accessorKey: "vehicle_plate",
                cell: ({ row }) =>
                    row.original.vehicle_plate || (
                        <span className="text-muted-foreground">—</span>
                    ),
            },
            {
                header: t("page.trips"),
                accessorKey: "orders_count",
                cell: ({ row }) => (
                    <span className="tabular-nums">
                        {row.original.orders_count}
                    </span>
                ),
            },
            {
                header: t("table.status"),
                id: "status",
                cell: ({ row }) => {
                    const s = statusBadge(row.original.status)
                    return <Badge variant={s.variant}>{t(s.labelKey)}</Badge>
                },
            },
            {
                header: t("fleet.drivers.revenue_cash"),
                accessorKey: "income_uzs",
                cell: ({ row }) => (
                    <span className="tabular-nums text-green-600">
                        {formatMoney(num(row.original.income_uzs))}
                    </span>
                ),
            },
            {
                header: t("fleet.drivers.salary_due"),
                accessorKey: "driver_earnings",
                cell: ({ row }) => {
                    const v = num(row.original.driver_earnings)
                    return v > 0 ? (
                        <span className="text-amber-600 font-medium whitespace-nowrap tabular-nums">
                            {formatMoney(v)}
                        </span>
                    ) : (
                        <span className="text-muted-foreground">—</span>
                    )
                },
            },
            {
                header: t("fleet.drivers.salary_status"),
                id: "salary_status",
                cell: ({ row }) => {
                    const total = num(row.original.driver_earnings)
                    const unpaid = num(row.original.salary_unpaid_uzs)
                    if (total <= 0) return <span className="text-muted-foreground">—</span>
                    if (unpaid <= 0)
                        return <Badge className="border-transparent bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/10">{t("status.given")}</Badge>
                    if (unpaid >= total)
                        return <Badge className="border-transparent bg-rose-500/10 text-rose-600 hover:bg-rose-500/10">{t("status.not_given")}</Badge>
                    return (
                        <Badge className="border-transparent bg-amber-500/10 text-amber-600 hover:bg-amber-500/10 whitespace-nowrap">
                            {t("fleet.drivers.salary_partial", { amount: formatMoneyText(unpaid) })}
                        </Badge>
                    )
                },
            },
        ],
        [t],
    )
}
