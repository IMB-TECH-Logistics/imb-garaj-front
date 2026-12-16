import { Badge } from "@/components/ui/badge"
import { formatMoney } from "@/lib/format-money"
import type { ColumnDef } from "@tanstack/react-table"
import { useMemo } from "react"
import { useTranslation } from "react-i18next"
import type { FuelMove, FuelProduct } from "./fuel-reserve-types"
import { fmtDate } from "./utils"

const Dash = () => <span className="text-muted-foreground">—</span>

export const useFuelProductCols = () => {
    const { t } = useTranslation()
    return useMemo<ColumnDef<FuelProduct>[]>(
        () => [
            { accessorKey: "name", header: t("form.name") },
            {
                id: "quantity",
                header: t("form.quantity"),
                cell: ({ row }) => (
                    <span className="whitespace-nowrap">
                        {formatMoney(row.original.qty_left)} {row.original.unit}
                    </span>
                ),
            },
            {
                id: "avg_price",
                header: t("texnik.breakdown.price"),
                cell: ({ row }) =>
                    row.original.avg_price == null ? <Dash /> : (
                        <span className="whitespace-nowrap">{formatMoney(row.original.avg_price)}</span>
                    ),
            },
            {
                id: "value",
                header: t("wh.total_sum"),
                cell: ({ row }) => (
                    <span className="font-medium whitespace-nowrap">
                        {formatMoney(row.original.value)} {t("page.som")}
                    </span>
                ),
            },
        ],
        [t],
    )
}

export const useFuelMoveCols = () => {
    const { t } = useTranslation()
    return useMemo<ColumnDef<FuelMove>[]>(
        () => [
            {
                id: "date",
                header: t("form.date"),
                cell: ({ row }) => <span className="whitespace-nowrap">{fmtDate(row.original.date)}</span>,
            },
            {
                id: "kind",
                header: t("wh.fuel.kind"),
                cell: ({ row }) => (
                    <Badge>{row.original.kind === "kirim" ? t("wh.fuel.kirim") : t("wh.fuel.chiqim")}</Badge>
                ),
            },
            { accessorKey: "product_name", header: t("wh.product") },
            {
                id: "qty",
                header: t("form.quantity"),
                cell: ({ row }) => <span className="whitespace-nowrap">{formatMoney(row.original.qty)}</span>,
            },
            {
                id: "unit_price",
                header: t("texnik.breakdown.price"),
                cell: ({ row }) =>
                    row.original.unit_price == null ? <Dash /> : (
                        <span className="whitespace-nowrap">{formatMoney(row.original.unit_price)}</span>
                    ),
            },
            {
                id: "total",
                header: t("form.amount"),
                cell: ({ row }) =>
                    row.original.total == null ? <Dash /> : (
                        <span className="font-medium whitespace-nowrap">
                            {formatMoney(row.original.total)} {t("page.som")}
                        </span>
                    ),
            },
            {
                id: "vehicle",
                header: t("form.truck_number"),
                cell: ({ row }) => row.original.vehicle_number ?? <Dash />,
            },
            {
                id: "supplier",
                header: t("wh.fuel.supplier"),
                cell: ({ row }) => row.original.supplier_name ?? <Dash />,
            },
        ],
        [t],
    )
}
