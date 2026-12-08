import Modal from "@/components/custom/modal"
import DeleteModal from "@/components/custom/delete-modal"
import { DataTable } from "@/components/ui/datatable"
import { KASSA_OVERVIEW, KASSA_PAYERS, KASSA_PAYMENT_REQUESTS, KASSA_SUMMARY } from "@/constants/api-endpoints"
import { useHasAction, useUser } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { usePost } from "@/hooks/usePost"
import { useQueryClient } from "@tanstack/react-query"
import { useSearch } from "@tanstack/react-router"
import { ReactNode, useState } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import DecisionRejectModal from "../decision-reject-modal"
import { PaymentRequestActions } from "./payment-request-actions"
import { usePaymentRequestColumns } from "./payment-requests-columns"
import { PaymentRequestsToolbar } from "./payment-requests-toolbar"
import type { PaymentRequest } from "./types"
import type { ListResponse } from '@/types/others'
import { type UrlSearch } from "@/lib/router-search"

type Props = { switcher: ReactNode }

const VstPaymentRequests = ({ switcher }: Props) => {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const search = useSearch({ strict: false }) as UrlSearch
    const { data: profile } = useUser()
    const hasControl = useHasAction("kassa_payment_requests_control")
    const [selected, setSelected] = useState<PaymentRequest | null>(null)
    const { openModal: openReject } = useModal("vst-request-reject")
    const { openModal: openCancel } = useModal("vst-request-cancel")
    const { data: payers } = useGet<{ id: number; name: string }[]>(KASSA_PAYERS)

    const params = {
        page: search.page,
        page_size: search.page_size,
        status: search.pr_status,
        payer: search.pr_payer,
        recipient_type: search.pr_type,
        from_date: search.from_date,
        to_date: search.to_date,
        search: search.pr_search,
    }
    const { data, isLoading } = useGet<ListResponse<PaymentRequest>>(KASSA_PAYMENT_REQUESTS, { params })

    const refresh = () => {
        queryClient.invalidateQueries({ queryKey: [KASSA_PAYMENT_REQUESTS] })
        queryClient.invalidateQueries({ queryKey: [KASSA_OVERVIEW] })
        queryClient.invalidateQueries({ queryKey: [KASSA_SUMMARY] })
    }

    const { mutate: pay, isPending: paying } = usePost({
        onSuccess: () => {
            toast.success(t("vst.paid_ok"))
            refresh()
        },
        meta: { skipGlobalError: true },
    })

    const canPay = (row: PaymentRequest) =>
        row.status === 10 &&
        (profile?.is_superuser ||
            (row.payer_type === 2 ? row.payer === profile?.id : hasControl))

    const canCancel = (row: PaymentRequest) =>
        row.status === 10 && (profile?.is_superuser || hasControl || row.creator === profile?.id)

    const columns = usePaymentRequestColumns()

    return (
        <>
            <DataTable
                numeration
                loading={isLoading}
                columns={columns}
                data={data?.results}
                rowAction={(row: PaymentRequest) => (
                    <PaymentRequestActions
                        row={row}
                        canPay={!!canPay(row)}
                        canCancel={!!canCancel(row)}
                        paying={paying}
                        pay={pay}
                        onReject={(r) => { setSelected(r); openReject() }}
                        onCancel={(r) => { setSelected(r); openCancel() }}
                        onAmountChanged={refresh}
                    />
                )}
                wrapperClassName="md:h-full flex flex-col"
                tableWrapperClassName="flex-1 min-h-0 overflow-auto"
                paginationProps={{
                    totalPages: data?.total_pages,
                    paramName: "page",
                    pageSizeParamName: "page_size",
                }}
                head={<PaymentRequestsToolbar switcher={switcher} count={data?.count} payers={payers} />}
            />
            <Modal modalKey="vst-request-reject" title={t("vst.reject_title")} size="max-w-md">
                <DecisionRejectModal
                    modalKey="vst-request-reject"
                    url={selected ? `${KASSA_PAYMENT_REQUESTS}/${selected.id}/reject` : undefined}
                    rejectStatus={-10}
                    refetchKeys={[KASSA_PAYMENT_REQUESTS, KASSA_OVERVIEW]}
                />
            </Modal>
            <DeleteModal
                modalKey="vst-request-cancel"
                path={KASSA_PAYMENT_REQUESTS}
                id={selected?.id}
                refetchKeys={[KASSA_PAYMENT_REQUESTS, KASSA_OVERVIEW]}
            />
        </>
    )
}

export default VstPaymentRequests
