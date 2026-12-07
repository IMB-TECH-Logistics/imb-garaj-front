import { DataTable } from "@/components/ui/datatable"
import { OWNER_MONTHLY_STATISTIC } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { ColumnDef } from "@tanstack/react-table"
import { useMemo } from "react"
import ParamTabs from "@/components/as-params/tabs"
import { useTranslation } from "react-i18next"
import { addMoney, sumMoneyBy } from "@/lib/money-math"
import { OWNER_VEHICLE_EXPENSES } from "@/constants/api-endpoints"
import { formatMoney } from "@/lib/format-money"
import { MonthRow, ExpensePage, VehicleKind, toNum, monthLabel, Money, useReportParams } from "./investor-report-parts"
import { VehicleExpenses } from "./vehicle-expenses"

export { VehicleExpenses }
export { useInvestors } from "./investor-report-parts"
export type { Investor } from "./investor-report-parts"
// Jami — backend `total` (butun tanlov; 1 qatorli sahifa so'raladi, ro'yxat yuklanmaydi)
const useExpenseTotal = (kind: VehicleKind) => {
    const params = useReportParams(undefined, kind)
    const { data, isLoading } = useGet<ExpensePage<unknown>>(OWNER_VEHICLE_EXPENSES, {
        params: { ...params, group: "vehicle", page: 1, page_size: 1 },
        enabled: !!params.from_date && !!params.to_date,
    })
    return { total: toNum(data?.total), isLoading }
}

export const VehicleExpensesByKind = () => {
    const { t } = useTranslation()
    const truck = useExpenseTotal("truck")
    const trailer = useExpenseTotal("trailer")
    const loading = truck.isLoading || trailer.isLoading

    const label = (text: string, total: number, isLoading: boolean) => (
        <span className="flex items-center gap-2">
            {text}
            <span className="text-xs tabular-nums text-red-600">
                {isLoading ? "…" : total ? <>−{formatMoney(total)}</> : "—"}
            </span>
        </span>
    )

    return (
        <ParamTabs
            paramName="exp_kind"
            right={
                <div className="text-sm text-muted-foreground">
                    {t("fin.finance_main.kind_total")}:{" "}
                    <span className="font-semibold">
                        {loading ? "…" : <Money value={addMoney(truck.total, trailer.total)} tone="expense" />}
                    </span>
                </div>
            }
            options={[
                {
                    value: "truck",
                    label: label(t("fin.finance_main.kind_truck"), truck.total, truck.isLoading),
                    content: <VehicleExpenses kind="truck" />,
                },
                {
                    value: "trailer",
                    label: label(t("fin.finance_main.kind_trailer"), trailer.total, trailer.isLoading),
                    content: <VehicleExpenses kind="trailer" />,
                },
            ]}
        />
    )
}

export const MonthlyReport = ({ vehicleId }: { vehicleId?: string | number | undefined }) => {
    const { t } = useTranslation()
    const params = useReportParams(vehicleId)
    const { data, isLoading } = useGet<MonthRow[]>(OWNER_MONTHLY_STATISTIC, {
        params,
        enabled: !!params.from_date && !!params.to_date,
    })

    const rows = useMemo<MonthRow[]>(() => {
        const list = (data ?? []).map((r) => ({ ...r, id: r.month }))
        if (list.length < 2) return list
        const sum = (k: keyof MonthRow) => sumMoneyBy(list, (r) => toNum(r[k] as string | number))
        return [
            ...list,
            {
                id: "total",
                month: "total",
                trip_count: sum("trip_count"),
                order_count: sum("order_count"),
                unpriced_count: sum("unpriced_count"),
                income: sum("income"),
                trip_expense: sum("trip_expense"),
                trip_profit: sum("trip_profit"),
                vehicle_expense: sum("vehicle_expense"),
                net: sum("net"),
                is_total: true,
            },
        ]
    }, [data])

    const columns = useMemo<ColumnDef<MonthRow>[]>(
        () => [
            {
                header: t("kassa.report_month"),
                accessorKey: "month",
                cell: ({ row }) => (
                    <span className="font-semibold">
                        {row.original.is_total ? t("page.total") : monthLabel(row.original.month, t)}
                    </span>
                ),
            },
            { header: t("fin.kv2.tab_trips"), accessorKey: "trip_count" },
            { header: t("page.trips"), accessorKey: "order_count" },
            {
                header: t("fin.cols.unpriced_trips"),
                accessorKey: "unpriced_count",
                cell: ({ row }) =>
                    row.original.unpriced_count ?
                        <span className="text-xs font-medium py-0.5 px-2 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                            {row.original.unpriced_count}
                        </span>
                    :   <span className="text-muted-foreground">—</span>,
            },
            {
                header: t("fin.cols.trip_income"),
                accessorKey: "income",
                cell: ({ row }) => <Money value={row.original.income} tone="income" />,
            },
            {
                header: t("fin.finance_main.trip_expense"),
                accessorKey: "trip_expense",
                cell: ({ row }) => <Money value={row.original.trip_expense} tone="expense" />,
            },
            {
                header: t("fin.cols.trip_profit"),
                accessorKey: "trip_profit",
                cell: ({ row }) => <Money value={row.original.trip_profit} tone="auto" />,
            },
            {
                header: t("fin.cols.vehicle_expense"),
                accessorKey: "vehicle_expense",
                cell: ({ row }) => <Money value={row.original.vehicle_expense} tone="expense" />,
            },
            {
                header: t("fin.inv.net_result"),
                accessorKey: "net",
                cell: ({ row }) => <Money value={row.original.net} tone="auto" />,
            },
        ],
        [t],
    )

    return (
        <div className="space-y-2">
            <DataTable
                columns={columns}
                data={rows}
                loading={isLoading}
                viewAll
                rowColor={(row: { is_total?: boolean | undefined }) =>
                    row.is_total ? "!bg-slate-200 dark:!bg-slate-700 hover:!bg-slate-200 dark:hover:!bg-slate-700" : ""
                }
            />
        </div>
    )
}
