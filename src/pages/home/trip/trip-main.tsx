import ParamInput from "@/components/as-params/input"
import DeleteModal from "@/components/custom/delete-modal"
import Modal from "@/components/custom/modal"
import { Button } from "@/components/ui/button"
import { DataTable } from "@/components/ui/datatable"
import { CASHFLOW_STATISTICS, MANAGERS_TRIPS } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { useHasAction } from "@/constants/useUser"
import { useGlobalStore } from "@/store/global-store"
import { useNavigate, useSearch } from "@tanstack/react-router"
import { CirclePlus, TrendingDown, CreditCard } from "lucide-react"
import { useCostCols } from "./cols"
import AddTrip from "./create"
import { formatMoney } from "@/lib/format-money"
import { useTranslation } from "react-i18next"
import type { ListResponse } from '@/types/others'
import type { TripRow } from '@/types/trip'
import type { UrlSearch } from "@/lib/router-search"

const ShiftStatisticMain = () => {
    const { t } = useTranslation()
    const search = useSearch({ strict: false })
    const navigate = useNavigate()
    const { getData, setData, clearKey } = useGlobalStore()
    // TripsViewSet/TripsUpdateView: apps.manager -> manager_flights_control (yozish)
    const hasControl = useHasAction("manager_flights_control")
    // CashFlowServiceView (apps.checkout -> manager_cashflow): ruxsatsiz rolga so'rov yuborilmaydi va kartalar ko'rsatilmaydi
    const canSeeCashflow = useHasAction(["manager_cashflow_view", "manager_cashflow_control"])
    const { openModal: openCreateModal } = useModal("create")
    const { openModal: openDeleteModal } = useModal("delete")

    const currentTrip = getData<TripRow>(MANAGERS_TRIPS)

    const { data, isLoading } = useGet<ListResponse<TripRow>>(MANAGERS_TRIPS, {
        params: {
            search: search.driver_name,
            page: search.page,
            page_size: search.page_size,
            ordering: (search as UrlSearch).ordering,
        },
    })
    const { data: cashflowData } = useGet<{ total_cashflow?: number | string | undefined; checkout_balance?: number | string | undefined }>(CASHFLOW_STATISTICS, {
        enabled: canSeeCashflow,
        params: {
            page: search.page,
            page_size: search.page_size,
        },
    })

    const columns = useCostCols()

    const handleCreate = () => {
        clearKey(MANAGERS_TRIPS)
        openCreateModal()
    }

    const handleEdit = (item: TripRow) => {
        setData(MANAGERS_TRIPS, item)
        openCreateModal()
    }

    const handleDelete = (row: { original: TripRow }) => {
        setData(MANAGERS_TRIPS, row.original)
        openDeleteModal()
    }

    const handleRowClick = (item: TripRow) => {
        const id = item?.id
        if (!id) return

        navigate({
            to: "/trip/$parentId",
            params: { parentId: id.toString() },
        })
    }

    return (
        <div className="space-y-3">
            {canSeeCashflow && <div className="grid grid-cols-2 gap-4 mb-2">
                <div
                    className="relative rounded-xl p-5 overflow-hidden"
                    style={{ background: "linear-gradient(135deg, #3d1a0a 0%, #5c2a10 100%)" }}
                >
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-20">
                        <TrendingDown size={72} className="text-orange-300" />
                    </div>

                    <div className="flex items-start justify-between relative z-10">
                                             <span className="text-orange-200 text-sm font-medium">{t("table.total_expense")}</span>
                        <div className="w-8 h-8 rounded-full bg-orange-700/60 flex items-center justify-center">
                            <TrendingDown size={16} className="text-orange-300" />
                        </div>
                    </div>
                    <div className="mt-4 relative z-10">
                        <span className="text-orange-400 text-2xl font-bold">
                            {formatMoney(cashflowData?.total_cashflow)}
                        </span>
                    </div>
                </div>

                <div
                    className="relative rounded-xl p-5 overflow-hidden"
                    style={{ background: "linear-gradient(135deg, #0f1a3d 0%, #1a2a5c 100%)" }}
                >
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-20">
                        <CreditCard size={72} className="text-blue-300" />
                    </div>

                    <div className="flex items-start justify-between relative z-10">
                        <span className="text-blue-200 text-sm font-medium">{t("page.main_balance")}</span>
                        <div className="w-8 h-8 rounded-full bg-blue-700/60 flex items-center justify-center">
                            <CreditCard size={16} className="text-blue-300" />
                        </div>
                    </div>
                    <div className="mt-4 relative z-10">
                        <span className="text-blue-300 text-2xl font-bold">
                             <span className="text-orange-400 text-2xl font-bold">
                            {formatMoney(cashflowData?.checkout_balance)}
                        </span>
                        </span>
                    </div>
                </div>
            </div>}

            <div className="flex justify-between items-center mb-3 gap-4">
                <ParamInput
                    name="driver_name"
                    fullWidth
                    searchKey="driver_name"
                />

                {hasControl && (
                    <Button
                        className="flex items-center gap-2"
                        onClick={handleCreate}
                    >
                        <CirclePlus size={18} />
                        {t("actions.add")}
                    </Button>
                )}
            </div>

            <DataTable
                manualSorting
                loading={isLoading}
                columns={columns}
                data={data?.results}
                numeration
                onEdit={hasControl ? ({ original }) => handleEdit(original) : undefined}
                onDelete={hasControl ? handleDelete : undefined}
                onRowClick={handleRowClick}
                head={
                    <div className="flex items-center gap-3 mb-3">
                        <h1 className="text-xl">{t("page.turnovers")}</h1>
                    </div>
                }
                paginationProps={{
                    totalPages: data?.total_pages,
                    paramName: "page",
                    pageSizeParamName: "page_size",
                }}
            />

            <Modal
                modalKey="create"
                size="max-w-2xl"
                classNameTitle="font-medium text-xl"
                title={`${t("page.trips")} ${currentTrip?.id ? t("actions.edit") : t("actions.add")}`}
            >
                <div className="max-h-[80vh] overflow-y-auto p-0.5">
                    <AddTrip />
                </div>
            </Modal>

            <DeleteModal path={MANAGERS_TRIPS} id={currentTrip?.id} />
        </div>
    )
}

export default ShiftStatisticMain