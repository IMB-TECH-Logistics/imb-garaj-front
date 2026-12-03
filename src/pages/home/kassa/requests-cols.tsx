import { format } from "date-fns"
import { Badge } from "@/components/ui/badge"
import { formatMoney } from "@/lib/format-money"
import { ColumnDef } from "@tanstack/react-table"
import { useMemo } from "react"
import { useTranslation } from "react-i18next"

export type CheckoutRequest = {
    id: number
    type: number
    status: number
    amount: string
    checkout_kind: "cash" | "card"
    comment: string | null
    rejected_comment: string | null
    executor: number | null
    executor_name: string | null
    approved_by: number | null
    approved_by_name: string | null
    approved_at: string | null
    created: string
}

export const STATUS_VARIANT: Record<number, "secondary" | "default" | "destructive" | "orange"> = {
    10: "orange",
    20: "default",
    [-10]: "destructive",
    [-20]: "secondary",
}

export const formatDateTime = (value: string) => {
    const d = new Date(value)
    if (isNaN(d.getTime())) return "-"
    return format(d, "dd/MM/yyyy HH:mm")
}

export const useRequestCols = (
    statusLabel: (status: number) => string,
) => {
    const { t } = useTranslation()
    return useMemo<ColumnDef<CheckoutRequest>[]>(
        () => [
            {
                header: t("form.date"),
                accessorKey: "created",
                enableSorting: true,
                cell: ({ row }) => (
                    <span className="whitespace-nowrap">
                        {formatDateTime(row.original.created)}
                    </span>
                ),
            },
            {
                header: t("table.type"),
                accessorKey: "type",
                cell: ({ row }) => (
                    <Badge variant={row.original.type === -1 ? "destructive" : "default"}>
                        {row.original.type === -1 ? t("form.expense") : t("form.income")}
                    </Badge>
                ),
            },
            {
                header: t("kassa.checkout_kind"),
                accessorKey: "checkout_kind",
                cell: ({ row }) =>
                    row.original.checkout_kind === "card" ?
                        t("kassa.card")
                    :   t("kassa.cash"),
            },
            {
                header: t("form.amount"),
                accessorKey: "amount",
                enableSorting: true,
                cell: ({ row }) => formatMoney(Number(row.original.amount)),
            },
            {
                header: t("kassa.executor"),
                accessorKey: "executor_name",
                cell: ({ row }) => row.original.executor_name || "—",
            },
            {
                header: t("form.comment"),
                accessorKey: "comment",
                cell: ({ row }) => row.original.comment || "—",
            },
            {
                header: t("table.status"),
                accessorKey: "status",
                cell: ({ row }) => (
                    <div className="flex flex-col gap-1">
                        <Badge variant={STATUS_VARIANT[row.original.status] ?? "secondary"}>
                            {statusLabel(row.original.status)}
                        </Badge>
                        {row.original.status === -10 && row.original.rejected_comment && (
                            <span className="text-xs text-muted-foreground">
                                {row.original.rejected_comment}
                            </span>
                        )}
                    </div>
                ),
            },
            {
                header: t("kassa.approved_by"),
                accessorKey: "approved_by_name",
                cell: ({ row }) => row.original.approved_by_name || "—",
            },
        ],
        [t, statusLabel],
    )
}
