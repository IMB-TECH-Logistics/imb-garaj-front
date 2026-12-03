import { Button } from "@/components/ui/button"
import { formatMoney } from "@/lib/format-money"
import { ColumnDef } from "@tanstack/react-table"
import { Wallet } from "lucide-react"
import { useMemo, type Dispatch, type SetStateAction } from "react"
import type { TFunction } from "i18next"
import type { WhDebtPayment, WhDebtor } from "./types"
import { fmtDate, toNumber } from "./utils"

export const money = (value: string | null | undefined, som: string) =>
    <span className="whitespace-nowrap">
        {formatMoney(value ?? 0)} {som}
    </span>

export const useDebtCols = (t: TFunction, hasControl: boolean, som: string, openPayment: () => void, setDebtor: Dispatch<SetStateAction<WhDebtor | null>>) => {
    return useMemo<ColumnDef<WhDebtor>[]>(() => {
        const base: ColumnDef<WhDebtor>[] = [
            {
                id: "name",
                header: t("wh.debt.debtor"),
                cell: ({ row }) => (
                    <span className="font-medium whitespace-nowrap">
                        {row.original.name}
                    </span>
                ),
            },
            {
                id: "taken",
                header: t("wh.debt.taken"),
                cell: ({ row }) => money(row.original.taken, som),
            },
            {
                id: "paid",
                header: t("wh.debt.paid"),
                cell: ({ row }) => money(row.original.paid, som),
            },
            {
                id: "balance",
                header: t("wh.debt.balance"),
                cell: ({ row }) => (
                    <span className="font-semibold">
                        {money(row.original.balance, som)}
                    </span>
                ),
            },
            {
                id: "last",
                header: t("wh.debt.last_payment"),
                cell: ({ row }) => (
                    <span className="whitespace-nowrap">
                        {fmtDate(row.original.last_payment_date)}
                    </span>
                ),
            },
        ]
        if (!hasControl) return base
        return [
            ...base,
            {
                id: "accept",
                header: "",
                cell: ({ row }) => (
                    <Button
                        size="sm"
                        variant="outline"
                        icon={<Wallet size={16} />}
                        disabled={!(toNumber(row.original.balance) > 0)}
                        onClick={() => {
                            setDebtor(row.original)
                            openPayment()
                        }}
                    >
                        {t("wh.debt.accept_payment")}
                    </Button>
                ),
            },
        ]
    }, [t, hasControl, som, openPayment, setDebtor])
}

export const usePaymentCols = (t: TFunction, som: string) => {
    return useMemo<ColumnDef<WhDebtPayment>[]>(
        () => [
            {
                id: "debtor",
                header: t("wh.debt.debtor"),
                cell: ({ row }) => (
                    <span className="font-medium whitespace-nowrap">
                        {row.original.tenant_name ?? row.original.tenant}
                    </span>
                ),
            },
            {
                id: "date",
                header: t("form.date"),
                cell: ({ row }) => (
                    <span className="whitespace-nowrap">
                        {fmtDate(row.original.date)}
                    </span>
                ),
            },
            {
                id: "amount",
                header: t("form.amount"),
                cell: ({ row }) => money(row.original.amount, som),
            },
            {
                id: "comment",
                header: t("form.comment"),
                cell: ({ row }) => <span>{row.original.comment || "—"}</span>,
            },
        ],
        [t, som],
    )
}
