import TableActions from "@/components/custom/table-actions"
import { Button } from "@/components/ui/button"
import { DataTable } from "@/components/ui/datatable"
import EmptyBox from "@/components/custom/empty-box"
import { ArrowLeft } from "lucide-react"
import { type StationCashFlowRow } from "./cashflow-cols"
import { StationStatsCards } from "./detail-stats"
import { PetrolDetailHeader } from "./detail-header"
import { PetrolDetailModals } from "./detail-modals"
import { usePetrolDetail } from "./use-petrol-detail"

const PetrolStationDetail = () => {
    const d = usePetrolDetail()
    const { t } = d

    if (d.notFound) {
        return (
            <div className="space-y-4 pb-6">
                <Button variant="ghost" onClick={d.goBack}>
                    <ArrowLeft size={18} />
                    {t("settings.petrol.back_to_list")}
                </Button>
                <h1 className="text-xl font-semibold">{t("page.petrol_not_found")}</h1>
                <EmptyBox height="h-[50vh]" />
            </div>
        )
    }

    return (
        <div className="space-y-4 pb-6">
            <PetrolDetailHeader
                t={t}
                station={d.station}
                activeTab={d.activeTab}
                setTab={d.setTab}
                hasControl={d.hasControl}
                goBack={d.goBack}
                openExpense={d.openExpense}
                openTopUp={d.openTopUp}
            />

            <StationStatsCards stats={d.stats} />

            <DataTable
                columns={d.columns}
                data={d.cashflows?.results ?? []}
                loading={d.isLoading}
                numeration
                rowAction={
                    d.hasControl ?
                        (row: StationCashFlowRow) => (
                            <TableActions
                                onEdit={() => d.handleEditCashFlow(row)}
                                onDelete={() => d.handleDeleteCashFlow(row)}
                            />
                        )
                    :   undefined
                }
                paginationProps={{
                    totalPages: d.cashflows?.total_pages,
                    paramName: "page",
                    pageSizeParamName: "page_size",
                    page_sizes: [25, 50, 100, 250],
                }}
            />

            <PetrolDetailModals
                t={t}
                stationId={d.stationId}
                editAction={d.editCashFlow.get()?.action}
                deletingCashFlow={d.deletingCashFlow}
                refetchAll={d.refetchAll}
            />
        </div>
    )
}

export default PetrolStationDetail
