import { formatMoney } from "@/lib/format-money"
import { ColumnDef } from "@tanstack/react-table"
import type { TFunction } from "i18next"
import { useMemo } from "react"
import { formatDateTime, type PayerReportRow } from "./types"

export const usePayerReportColumns = (t: TFunction) => {
    return useMemo<ColumnDef<PayerReportRow>[]>(
        () => [
            {
                header: t("form.date"),
                accessorKey: "paid_at",
                cell: ({ row }) => <span className="whitespace-nowrap">{formatDateTime(row.original.paid_at)}</span>,
            },
            {
                header: t("vst.recipient"),
                accessorKey: "driver_name",
                cell: ({ row }) => row.original.driver_name || row.original.category || "—",
            },
            {
                header: t("vst.vehicle_short"),
                accessorKey: "vehicle",
                cell: ({ row }) => row.original.vehicle || "—",
            },
            {
                header: t("form.amount"),
                accessorKey: "amount",
                cell: ({ row }) => <span className="font-medium">{formatMoney(Number(row.original.amount))}</span>,
            },
            {
                header: t("vst.creator"),
                accessorKey: "creator_name",
                cell: ({ row }) => row.original.creator_name || "—",
            },
            {
                header: t("form.comment"),
                accessorKey: "comment",
                cell: ({ row }) => row.original.comment || "—",
            },
            {
                header: t("vst.in_report"),
                accessorKey: "payer_report",
                cell: ({ row }) => (row.original.payer_report ? `#${row.original.payer_report}` : "—"),
            },
        ],
        [t],
    )
}
