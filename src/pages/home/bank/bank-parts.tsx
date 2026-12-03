import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { formatMoney } from "@/lib/format-money"
import { cn } from "@/lib/utils"
import { ColumnDef } from "@tanstack/react-table"
import { format } from "date-fns"
import { useMemo } from "react"
import { useTranslation } from "react-i18next"
import type { BankEditRow } from "./types"

export type BankOverview = {
    balance: string
    opening_balance: string
    total_income: string
    total_expense: string
    closing_balance: string
}

export type BankTransaction = BankEditRow & {
    source: string
    manual: boolean
    editable: boolean
    payment_type: string | null
    petrol_station: string | null
    vehicle: string | null
    executor: string | null
}

export const StatCard = ({
    icon,
    tone,
    label,
    value,
    hint,
    valueClass,
}: {
    icon: React.ReactNode
    tone: string
    label: string
    value: React.ReactNode
    hint?: React.ReactNode | undefined
    valueClass?: string | undefined
}) => (
    <Card className="h-full">
        <CardContent className="p-4 h-full flex items-center gap-3">
            <div className={cn("w-10 h-10 rounded-full flex items-center justify-center shrink-0", tone)}>
                {icon}
            </div>
            <div className="min-w-0">
                <div className="text-xs text-muted-foreground uppercase tracking-wider">{label}</div>
                <div className={cn("text-xl font-semibold tabular-nums truncate", valueClass)}>{value}</div>
                {hint && <div className="text-xs text-muted-foreground tabular-nums truncate">{hint}</div>}
            </div>
        </CardContent>
    </Card>
)

export const formatDateTime = (s?: string | null) => {
    if (!s) return "—"
    const d = new Date(s)
    return isNaN(d.getTime()) ? s : format(d, "dd/MM/yyyy HH:mm")
}

export const useBankColumns = () => {
    const { t } = useTranslation()
    return useMemo<ColumnDef<BankTransaction>[]>(
        () => [
            {
                accessorKey: "created",
                header: t("bank_page.date"),
                size: 120,
                cell: ({ row }) => <span className="whitespace-nowrap">{formatDateTime(row.original.created)}</span>,
            },
            {
                accessorKey: "kind",
                header: t("bank_page.kind"),
                size: 80,
                cell: ({ row }) =>
                    row.original.kind === "kirim" ?
                        <Badge className="bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/10">{t("bank_page.income")}</Badge>
                    :   <Badge className="bg-rose-500/10 text-rose-700 hover:bg-rose-500/10">{t("bank_page.expense")}</Badge>,
            },
            {
                accessorKey: "amount",
                header: t("bank_page.amount"),
                cell: ({ row }) => (
                    <span
                        className={cn(
                            "tabular-nums font-medium whitespace-nowrap",
                            row.original.kind === "kirim" ? "text-emerald-600" : "text-rose-600",
                        )}
                    >
                        {row.original.kind === "kirim" ? "+" : "-"}
                        {formatMoney(Number(row.original.amount))}
                    </span>
                ),
            },
            {
                accessorKey: "source",
                header: t("bank_page.source"),
                cell: ({ row }) => (
                    <div className="flex flex-col">
                        <span>{row.original.source || "—"}</span>

                        {row.original.payment_type && (
                            <span className="text-xs text-muted-foreground">{row.original.payment_type}</span>
                        )}
                    </div>
                ),
            },
            {
                accessorKey: "vehicle",
                header: t("bank_page.vehicle"),
                cell: ({ row }) => <span className="whitespace-nowrap">{row.original.vehicle || "—"}</span>,
            },
            {
                accessorKey: "petrol_station",
                header: t("bank_page.station"),
                cell: ({ row }) => row.original.petrol_station || "—",
            },
            {
                accessorKey: "comment",
                header: t("bank_page.comment"),
                meta: { className: "min-w-[360px] w-[40%]" },
                cell: ({ row }) => (
                    <span className="block whitespace-normal break-words text-sm">{row.original.comment || "—"}</span>
                ),
            },
            {
                accessorKey: "executor",
                header: t("bank_page.executor"),
                cell: ({ row }) => row.original.executor || "—",
            },
        ],
        [t],
    )
}
