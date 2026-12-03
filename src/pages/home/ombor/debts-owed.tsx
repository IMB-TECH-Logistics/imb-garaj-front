import DeleteModal from "@/components/custom/delete-modal"
import Modal from "@/components/custom/modal"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DataTable } from "@/components/ui/datatable"
import { WAREHOUSE_DEBT_PAYMENTS, WAREHOUSE_DEBTS } from "@/constants/api-endpoints"
import { useHasAction } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { formatMoney, formatMoneyText } from "@/lib/format-money"
import { useQueryClient } from "@tanstack/react-query"
import { useSearch } from "@tanstack/react-router"
import { ColumnDef } from "@tanstack/react-table"
import { Wallet } from "lucide-react"
import { useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import type { OmborSearchParams, WhDebtPayment, WhDebtor } from "./types"
import { fmtDate, toNumber } from "./utils"
import type { ListResponse } from '@/types/others'
import { PAYMENT_MODAL_KEY, PAYMENT_DELETE_KEY, invalidateWarehouse, PaymentForm } from "./debts-payment-form"

export const Summary = ({
    taken,
    paid,
    balance,
}: {
    taken: string
    paid: string
    balance: string
}) => {
    const { t } = useTranslation()
    const items = [
        { label: t("wh.debt.taken"), value: taken },
        { label: t("wh.debt.paid"), value: paid },
        { label: t("wh.debt.balance"), value: balance },
    ]
    return (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
            {items.map((item) => (
                <div key={item.label} className="rounded-lg bg-muted/60 p-3">
                    <div className="text-xs text-muted-foreground">
                        {item.label}
                    </div>
                    <div className="text-base font-semibold tabular-nums">
                        {formatMoney(item.value)} {t("page.som")}
                    </div>
                </div>
            ))}
        </div>
    )
}

export const money = (value: string | null | undefined, som: string) =>
    <span className="whitespace-nowrap">
        {formatMoney(value ?? 0)} {som}
    </span>

export const OwedPart = () => {
    const { t } = useTranslation()
    const search = useSearch({ strict: false }) as OmborSearchParams
    const hasControl = useHasAction("warehouse_control")
    const queryClient = useQueryClient()
    const { openModal: openPayment } = useModal(PAYMENT_MODAL_KEY)
    const { openModal: openDelete } = useModal(PAYMENT_DELETE_KEY)
    const [debtor, setDebtor] = useState<WhDebtor | null>(null)
    const [payment, setPayment] = useState<WhDebtPayment | null>(null)

    const { data: debts, isLoading: debtsLoading } = useGet<
        ListResponse<WhDebtor>
    >(WAREHOUSE_DEBTS, {
        params: { page: search.page, page_size: search.page_size },
    })
    const { data: payments, isLoading: paymentsLoading } = useGet<
        ListResponse<WhDebtPayment>
    >(WAREHOUSE_DEBT_PAYMENTS, {
        params: {
            direction: "received",
            page: search.ppage,
            page_size: search.ppage_size,
        },
    })

    const som = t("page.som")

    const debtCols = useMemo<ColumnDef<WhDebtor>[]>(() => {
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
    }, [t, hasControl, som, openPayment])

    const paymentCols = useMemo<ColumnDef<WhDebtPayment>[]>(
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

    return (
        <div className="flex flex-col gap-6">
            <DataTable
                numeration
                loading={debtsLoading}
                columns={debtCols}
                data={debts?.results}
                height="h-40"
                className="min-w-[760px]"
                paginationProps={{
                    totalPages: debts?.total_pages,
                    paramName: "page",
                    pageSizeParamName: "page_size",
                }}
                head={
                    <div className="flex items-center gap-2 mb-3">
                        <h2 className="text-base font-medium">
                            {t("wh.debt.owed_to_me")}
                        </h2>
                        <Badge>{debts?.count ?? 0}</Badge>
                    </div>
                }
            />
            <DataTable
                numeration
                loading={paymentsLoading}
                columns={paymentCols}
                data={payments?.results}
                height="h-40"
                className="min-w-[640px]"
                onDelete={
                    hasControl ?
                        (row) => {
                            setPayment(row.original)
                            openDelete()
                        }
                    :   undefined
                }
                paginationProps={{
                    totalPages: payments?.total_pages,
                    paramName: "ppage",
                    pageSizeParamName: "ppage_size",
                }}
                head={
                    <div className="flex items-center gap-2 mb-3">
                        <h2 className="text-base font-medium">
                            {t("wh.debt.payments_received")}
                        </h2>
                        <Badge>{payments?.count ?? 0}</Badge>
                    </div>
                }
            />
            {hasControl && debtor && (
                <Modal
                    modalKey={PAYMENT_MODAL_KEY}
                    title={t("wh.debt.accept_payment")}
                    size="max-w-md"
                >
                    <PaymentForm key={debtor.id} debtor={debtor} />
                </Modal>
            )}
            {hasControl && (
                <DeleteModal
                    modalKey={PAYMENT_DELETE_KEY}
                    path={WAREHOUSE_DEBT_PAYMENTS}
                    id={payment?.id}
                    name={
                        payment ?
                            t("wh.debt.payment_delete_name", {
                                date: fmtDate(payment.date),
                                amount: formatMoneyText(payment.amount),
                            })
                        :   ""
                    }
                    disableRefetch
                    onSuccessAction={() => invalidateWarehouse(queryClient)}
                />
            )}
        </div>
    )
}
