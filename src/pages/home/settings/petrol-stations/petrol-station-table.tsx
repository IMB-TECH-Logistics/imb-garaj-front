import { DataTable } from "@/components/ui/datatable"
import { SETTINGS_PETROL_STATIONS } from "@/constants/api-endpoints"
import { useNavigate } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"
import type { ListResponse } from "@/types/others"
import TableHeader from "../table-header"
import { type FuelType, type PetrolStationRow, usePetrolStationColumns } from "./cols"
import { type PetrolStats, PetrolStatsGrid } from "./petrol-stats"
import { PetrolReportPopover } from "./report-popover"
import type { usePetrolReport } from "./use-petrol-report"

type RowArg = { original: PetrolStationRow }

interface Props {
    stats?: PetrolStats | undefined
    isMixed: boolean
    isCash: boolean
    fuel: FuelType
    hasControl: boolean
    isLoading: boolean
    data?: ListResponse<PetrolStationRow> | undefined
    report: ReturnType<typeof usePetrolReport>
    onEdit: (row: RowArg) => void
    onDelete: (row: RowArg) => void
}

export const PetrolStationTable = ({ stats, isMixed, isCash, fuel, hasControl, isLoading, data, report, onEdit, onDelete }: Props) => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const columns = usePetrolStationColumns(fuel)
    return (
        <>
            <PetrolStatsGrid stats={stats} isMixed={isMixed} fuel={fuel} />
            <DataTable
                loading={isLoading}
                manualSorting
                columns={columns}
                data={data?.results}
                onDelete={hasControl && !isCash ? onDelete : undefined}
                onEdit={hasControl && !isCash ? onEdit : undefined}
                onRowClick={(row) =>
                    navigate({
                        to: "/petrol-stations/$id",
                        params: { id: String(row.id) },
                    })
                }
                numeration
                paginationProps={{
                    totalPages: data?.total_pages,
                    paramName: "page",
                    pageSizeParamName: "page_size",
                }}
                head={
                    <TableHeader
                        fileName={t("nav.petrol")}

                        url="excel"
                        storeKey={
                            hasControl && !isCash ? SETTINGS_PETROL_STATIONS : undefined
                        }
                        pageKey="page"
                        count={data?.count}
                        extraBeforeAdd={
                        <PetrolReportPopover
                            {...report}
                        />
                        }
                    />
                }
            />
        </>
    )
}
