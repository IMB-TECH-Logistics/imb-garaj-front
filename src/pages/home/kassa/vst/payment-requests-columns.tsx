import { Badge } from "@/components/ui/badge"
import { formatMoney } from "@/lib/format-money"
import { ColumnDef } from "@tanstack/react-table"
import { useCallback, useMemo } from "react"
import { useTranslation } from "react-i18next"
import { formatDateTime, type PaymentRequest } from "./types"

const STATUS_VARIANT: Record<number, "secondary" | "default" | "destructive" | "orange"> = {
    10: "orange",
    20: "default",
    [-10]: "destructive",
    [-20]: "secondary",
}

export const usePaymentRequestColumns = () => {
    const { t } = useTranslation()
    const statusLabel = useCallback((s: number) =>
        s === 10 ? t("vst.st_pending")
        : s === 20 ? t("vst.st_paid")
        : s === -10 ? t("vst.st_rejected")
        : t("vst.st_canceled"), [t])

    const columns = useMemo<ColumnDef<PaymentRequest>[]>(
        () => [
            {
                header: t("form.date"),
                accessorKey: "created",
                cell: ({ row }) => <span className="whitespace-nowrap">{formatDateTime(row.original.created)}</span>,
            },
            {
                header: t("vst.recipient"),
                accessorKey: "driver_name",
                cell: ({ row }) =>
                    row.original.recipient_type === 1 ?
                        <span>{row.original.driver_name}</span>
                    :   <span className="text-muted-foreground">
                            {row.original.category_name}
                            {row.original.vehicle_number ? ` · ${row.original.vehicle_number}` : ""}
                        </span>,
            },
            {
                header: t("form.amount"),
                accessorKey: "amount",
                cell: ({ row }) => (
                    <span className="font-medium">
                        {row.original.amount == null ? "—" : formatMoney(Number(row.original.amount))}
                    </span>
                ),
            },
            {
                header: t("vst.who_pays"),
                accessorKey: "payer_name",
                cell: ({ row }) =>
                    row.original.payer_type === 2 ? row.original.payer_name : t("vst.payer_garage"),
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
                header: t("table.status"),
                accessorKey: "status",
                cell: ({ row }) => (
                    <div className="flex flex-col gap-1">
                        <Badge variant={STATUS_VARIANT[row.original.status] ?? "secondary"}>
                            {statusLabel(row.original.status)}
                        </Badge>
                        {row.original.status === 20 && (
                            <span className="text-xs text-muted-foreground whitespace-nowrap">
                                {formatDateTime(row.original.paid_at)}
                            </span>
                        )}
                        {row.original.status === -10 && row.original.rejected_comment && (
                            <span className="text-xs text-muted-foreground">{row.original.rejected_comment}</span>
                        )}
                    </div>
                ),
            },
        ],
        [t, statusLabel],
    )

    return columns
}
