import DeleteModal from "@/components/custom/delete-modal"
import Modal from "@/components/custom/modal"
import { Badge } from "@/components/ui/badge"
import { DataTable } from "@/components/ui/datatable"
import { WAREHOUSE_DEBT_PAYMENTS, WAREHOUSE_DEBTS } from "@/constants/api-endpoints"
import { useHasAction } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { formatMoney, formatMoneyText } from "@/lib/format-money"
import { useQueryClient } from "@tanstack/react-query"
import { useSearch } from "@tanstack/react-router"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import type { OmborSearchParams, WhDebtPayment, WhDebtor } from "./types"
import { fmtDate } from "./utils"
import type { ListResponse } from '@/types/others'
import { money, useDebtCols, usePaymentCols } from "./debts-owed-cols"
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

export { money }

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

    const debtCols = useDebtCols(t, hasControl, som, openPayment, setDebtor)
    const paymentCols = usePaymentCols(t, som)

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
