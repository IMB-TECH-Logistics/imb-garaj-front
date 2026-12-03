import { todayDate } from "@/lib/today-iso"
import Modal from "@/components/custom/modal"
import { DataTable } from "@/components/ui/datatable"
import { KASSA_PAYER_REPORTS, KASSA_PAYERS, KASSA_PAYMENT_REQUESTS } from "@/constants/api-endpoints"
import { useHasAction, useUser } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { usePost } from "@/hooks/usePost"
import { handleFormError } from "@/lib/show-form-errors"
import { useQueryClient } from "@tanstack/react-query"
import { useSearch } from "@tanstack/react-router"
import { format, startOfMonth } from "date-fns"
import { ReactNode, useState } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import DecisionRejectModal from "../decision-reject-modal"
import { PayerReportDetail } from "./payer-report-detail"
import { usePayerReportColumns } from "./payer-report-columns"
import { PayerReportList } from "./payer-report-list"
import { PayerReportSummary } from "./payer-report-summary"
import { PayerReportToolbar } from "./payer-report-toolbar"
import { type PayerReportData, type PayerReportListRow } from "./types"
import type { ListResponse } from '@/types/others'
import { type UrlSearch } from "@/lib/router-search"

type Props = { switcher: ReactNode }

const VstPayerReport = ({ switcher }: Props) => {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const search = useSearch({ strict: false }) as UrlSearch
    const { data: profile } = useUser()
    const hasApprove = useHasAction("manager_cashflow_approve_control")
    const { data: payers } = useGet<{ id: number; name: string }[]>(KASSA_PAYERS)
    const [selectedReport, setSelectedReport] = useState<number | null>(null)
    const { openModal: openReject } = useModal("vst-report-reject")
    const { openModal: openDetail } = useModal("vst-report-detail")

    const today = todayDate()
    const fromDate = search.from_date ?? format(startOfMonth(today), "yyyy-MM-dd")
    const toDate = search.to_date ?? format(today, "yyyy-MM-dd")
    const isPayerOnly = !profile?.is_superuser && !!profile?.actions?.includes("kassa_payer_view") &&
        !profile?.actions?.includes("kassa_payment_requests_view")
    const payerId = search.rp_payer ?? (isPayerOnly ? profile?.id : payers?.length === 1 ? payers[0]!.id : undefined)

    const previewParams = { payer: payerId, from_date: fromDate, to_date: toDate }
    const { data: preview, isLoading } = useGet<PayerReportData>(`${KASSA_PAYER_REPORTS}/preview`, {
        params: previewParams,
        enabled: !!payerId,
    })
    const { data: reports } = useGet<ListResponse<PayerReportListRow>>(KASSA_PAYER_REPORTS, {
        params: { payer: payerId, page_size: 20 },
    })
    const { data: detail } = useGet<PayerReportData>(`${KASSA_PAYER_REPORTS}/${selectedReport}`, {
        enabled: !!selectedReport,
    })

    const refresh = () => {
        queryClient.invalidateQueries({ queryKey: [KASSA_PAYER_REPORTS] })
        queryClient.invalidateQueries({ queryKey: [`${KASSA_PAYER_REPORTS}/preview`] })
        queryClient.invalidateQueries({ queryKey: [KASSA_PAYMENT_REQUESTS] })
    }

    const { mutate: submit, isPending: submitting } = usePost({
        onSuccess: () => {
            toast.success(t("vst.report_submitted"))
            refresh()
        },
        meta: { skipGlobalError: true },
    })
    const { mutate: decide } = usePost({
        onSuccess: () => {
            toast.success(t("toast.updated"))
            refresh()
        },
        meta: { skipGlobalError: true },
    })

    const unreported = (preview?.rows ?? []).filter((r) => !r.payer_report)

    const columns = usePayerReportColumns(t)

    return (
        <>
            <DataTable
                numeration
                loading={isLoading}
                columns={columns}
                data={preview?.rows}
                wrapperClassName="md:h-full flex flex-col"
                tableWrapperClassName="flex-1 min-h-0 overflow-auto"
                head={
                    <div className="flex flex-col gap-3 mb-3">
                        <PayerReportToolbar
                            switcher={switcher}
                            isPayerOnly={isPayerOnly}
                            payers={payers}
                            payerId={payerId}
                            previewParams={previewParams}
                            fromDate={fromDate}
                            toDate={toDate}
                            unreportedCount={unreported.length}
                            submitting={submitting}
                            submit={submit}
                        />
                        <PayerReportSummary preview={preview} unreportedCount={unreported.length} />
                        <PayerReportList
                            reports={reports}
                            hasApprove={hasApprove}
                            profileId={profile?.id}
                            onOpen={(id) => {
                                setSelectedReport(id)
                                openDetail()
                            }}
                            onApprove={(id) =>
                                decide(`${KASSA_PAYER_REPORTS}/${id}/decision`, { status: 30 }, {
                                    onError: (e: unknown) => handleFormError(e),
                                })
                            }
                            onReject={(id) => {
                                setSelectedReport(id)
                                openReject()
                            }}
                        />
                    </div>
                }
            />
            <Modal modalKey="vst-report-reject" title={t("vst.reject_report")} size="max-w-md">
                <DecisionRejectModal
                    modalKey="vst-report-reject"
                    url={selectedReport ? `${KASSA_PAYER_REPORTS}/${selectedReport}/decision` : undefined}
                    rejectStatus={-10}
                    refetchKeys={[KASSA_PAYER_REPORTS, `${KASSA_PAYER_REPORTS}/preview`]}
                />
            </Modal>
            <Modal modalKey="vst-report-detail" title={`${t("vst.report")} #${selectedReport ?? ""}`} size="max-w-3xl">
                <PayerReportDetail detail={detail} />
            </Modal>
        </>
    )
}

export default VstPayerReport
