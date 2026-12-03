import ParamDateRange from "@/components/as-params/date-picker-range"
import Modal from "@/components/custom/modal"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { KASSA_DRIVER_LEDGER, KASSA_OVERVIEW, KASSA_SUMMARY } from "@/constants/api-endpoints"
import { useHasAction, useUser } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { useNavigate, useSearch } from "@tanstack/react-router"
import { useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { OverviewState } from "../v2/overview-state"
import { VstActionButtons } from "./action-buttons"
import { VstDriversList } from "./drivers-list"
import VstGarageModal from "./garage-modal"
import { VstLedgerBody } from "./ledger-body"
import { type LedgerRow } from "./parts"
import VstPayerReport from "./payer-report"
import VstPaymentRequests from "./payment-requests"
import VstRequestModal, { VST_REQUEST_MODAL } from "./request-modal"
import { VstPayerPaid, VstSummaryBoxes } from "./summary-boxes"
import { type VstOverview, type VstSummary } from "./types"
import { type UrlSearch } from "@/lib/router-search"

const VstKassa = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const search = useSearch({ strict: false }) as UrlSearch
    const { data: profile } = useUser()
    const canSeeKassa = useHasAction(["kassa_payment_requests_view", "kassa_payment_requests_control", "manager_cashflow_view"])
    const canRequest = useHasAction("kassa_payment_requests_control")
    const canGarage = useHasAction("manager_cashflow_control")
    const { openModal: openRequest } = useModal(VST_REQUEST_MODAL)
    const { openModal: openIncome } = useModal("vst-garage-income")
    const { openModal: openExpense } = useModal("vst-garage-expense")
    const { openModal: openLedger } = useModal("vst-driver-ledger")
    const [ledgerDriver, setLedgerDriver] = useState<{ id: number; name: string } | null>(null)

    const { data: overview, isError: overviewError, refetch: refetchOverview } = useGet<VstOverview>(KASSA_OVERVIEW, { enabled: canSeeKassa })
    const { data: summary, isError: summaryError, refetch: refetchSummary } = useGet<VstSummary>(KASSA_SUMMARY, {
        params: { from_date: search.from_date, to_date: search.to_date },
        enabled: canSeeKassa,
    })
    const { data: ledger } = useGet<{ balance: string; rows: LedgerRow[] }>(
        `${KASSA_DRIVER_LEDGER}/${ledgerDriver?.id}/ledger`,
        { enabled: !!ledgerDriver },
    )

    const view: "requests" | "report" = search.vst_view === "report" ? "report" : "requests"
    const switcher = (
        <Tabs
            value={view}
            onValueChange={(val) =>
                navigate({ search: { ...search, vst_view: val === "requests" ? undefined : val, page: undefined } as never })
            }
        >
            <TabsList>
                <TabsTrigger value="requests">
                    {t("vst.requests_tab")}
                    {!!overview?.pending_requests.count && (
                        <Badge variant="orange" className="ml-1.5 h-5 px-1.5">{overview.pending_requests.count}</Badge>
                    )}
                </TabsTrigger>
                <TabsTrigger value="report">{t("vst.report_tab")}</TabsTrigger>
            </TabsList>
        </Tabs>
    )

    const drivers = useMemo(() => overview?.drivers.items ?? [], [overview])

    return (
        <div className="grid grid-cols-1 md:grid-cols-[340px_1fr] gap-3 md:h-full min-h-0">
            {canSeeKassa ?
                <Card className="md:h-full min-h-0 overflow-hidden">
                    <CardContent className="p-3 flex flex-col gap-3 h-full min-h-0 overflow-y-auto">
                        <ParamDateRange from="from_date" to="to_date" addButtonProps={{ className: "w-full justify-start !bg-muted/50" }} />

                        {overview && summary ? (
                            <VstSummaryBoxes overview={overview} summary={summary} />
                        ) : (
                            <OverviewState bare error={overviewError || summaryError} onRetry={() => { void refetchOverview(); void refetchSummary() }} />
                        )}
                        <VstPayerPaid summary={summary} />

                        <VstActionButtons canRequest={canRequest} canGarage={canGarage} openRequest={openRequest} openIncome={openIncome} openExpense={openExpense} />

                        <VstDriversList
                            drivers={drivers}
                            onPick={(d) => {
                                setLedgerDriver({ id: d.driver_id, name: d.full_name })
                                openLedger()
                            }}
                        />
                    </CardContent>
                </Card>
            :   <Card className="md:h-full">
                    <CardContent className="p-4 flex flex-col gap-2">
                        <p className="font-semibold">{profile?.first_name} {profile?.last_name}</p>
                        <p className="text-sm text-muted-foreground">
                            {t("vst.payer_hint")}
                        </p>
                    </CardContent>
                </Card>
            }

            <div className="w-full min-w-0 md:h-full min-h-0">
                {view === "report" ?
                    <VstPayerReport switcher={switcher} />
                :   <VstPaymentRequests switcher={switcher} />}
            </div>

            <Modal modalKey={VST_REQUEST_MODAL} title={t("vst.new_request")}>
                <VstRequestModal />
            </Modal>
            <Modal modalKey="vst-garage-income" title={t("vst.garage_income")} size="max-w-md">
                <VstGarageModal modalKey="vst-garage-income" kind="income" />
            </Modal>
            <Modal modalKey="vst-garage-expense" title={t("vst.garage_expense")} size="max-w-md">
                <VstGarageModal modalKey="vst-garage-expense" kind="expense" />
            </Modal>
            <Modal modalKey="vst-driver-ledger" title={ledgerDriver?.name ?? ""} size="max-w-2xl">
                <VstLedgerBody ledger={ledger} />
            </Modal>
        </div>
    )
}

export default VstKassa
