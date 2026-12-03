import { Badge } from "@/components/ui/badge"
import { DataTable } from "@/components/ui/datatable"
import { useHasAction } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { useNavigate, useSearch } from "@tanstack/react-router"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import TableHeader from "../table-header"
import { useSalaryColumns, VILOYAT_TARIFFS, type ViloyatTariffRow, type ViloyatTariffsResponse } from "./cols"
import SalaryHeaderActions from "./header-actions"
import SalaryModals from "./salary-modals"
import PrastoyCard from "./prastoy-card"
import { useTariffRows } from "./use-tariff-rows"
import { looseSearch } from "@/lib/router-search"
import type { UrlSearch } from "@/lib/router-search"

const DriverSalariesPage = () => {
    const { t } = useTranslation()
    const hasControl = useHasAction("settings_driver_salaries_control")
    const search = useSearch({ strict: false }) as UrlSearch
    const navigate = useNavigate()

    const { openModal: openBulkModal } = useModal("bulk-salary")
    const { openModal: openEditModal } = useModal("edit-salary")
    const { openModal: openCitiesModal } = useModal("separate-cities")
    const onlyUnpriced = String(search.sf_unpriced ?? "") === "1"
    const [editingRow, setEditingRow] = useState<ViloyatTariffRow | null>(null)
    const [selectedRows, setSelectedRows] = useState<ViloyatTariffRow[]>([])
    const [clearSelectionTick, setClearSelectionTick] = useState(0)

    const { data, isLoading } = useGet<ViloyatTariffsResponse>(VILOYAT_TARIFFS)

    const viloyat: string | undefined = search.sf_viloyat
        ? String(search.sf_viloyat)
        : undefined
    const query: string = String(search.salary_search ?? "")
        .trim()
        .toLowerCase()

    const internalLabel = (name: string) => t("page.vt_internal", { name })

    const { rows, unpricedTotal } = useTariffRows(data, viloyat, query, onlyUnpriced)

    const columns = useSalaryColumns()

    const setViloyat = (val: string | number | null) =>
        navigate({
            search: looseSearch((prev: Record<string, unknown>) => ({
                ...prev,
                sf_viloyat: val ? String(val) : undefined,
                page: undefined,
            })),
        })

    const setOnlyUnpriced = (val: boolean) =>
        navigate({
            search: looseSearch((prev: Record<string, unknown>) => ({
                ...prev,
                sf_unpriced: val ? "1" : undefined,
                page: undefined,
            })),
        })

    const handleEdit = (row: { original: ViloyatTariffRow }) => {
        setEditingRow(row.original)
        openEditModal()
    }

    return (
        <>
            {data && "prastoy_daily_amount" in data && (
                <PrastoyCard
                    amount={data.prastoy_daily_amount ?? null}
                    validFrom={data.prastoy_valid_from}
                    canEdit={hasControl}
                />
            )}
            <DataTable
                loading={isLoading}
                columns={columns}
                data={rows}
                selecteds_row={hasControl}
                onEdit={hasControl ? handleEdit : undefined}
                onSelectedRowsChange={setSelectedRows}
                clearSelectionTrigger={clearSelectionTick}
                numeration
                paginationProps={{
                    paramName: "page",
                    pageSizeParamName: "page_size",
                    page_sizes: [25, 50, 100],
                    PageSize: 100,
                }}
                head={
                    <TableHeader
                        fileName={t("page.vt_title")}
                        url="excel"
                        pageKey="page"
                        count={rows.length}
                        extraTitle={
                            selectedRows.length > 0 ? (
                                <Badge variant="secondary" className="text-sm">
                                    {t("page.vt_selected", {
                                        count: selectedRows.length,
                                    })}
                                </Badge>
                            ) : null
                        }
                        extraRight={
                            <SalaryHeaderActions
                                data={data}
                                onlyUnpriced={onlyUnpriced}
                                setOnlyUnpriced={setOnlyUnpriced}
                                unpricedTotal={unpricedTotal}
                                openCitiesModal={openCitiesModal}
                                viloyat={viloyat}
                                setViloyat={setViloyat}
                                showBulk={hasControl && selectedRows.length > 0}
                                openBulkModal={openBulkModal}
                            />
                        }
                    />
                }
            />
            <SalaryModals
                editingRow={editingRow}
                internalLabel={internalLabel}
                hasControl={hasControl}
                selectedRows={selectedRows}
                onApplied={() => setClearSelectionTick((n) => n + 1)}
            />
        </>
    )
}

export default DriverSalariesPage