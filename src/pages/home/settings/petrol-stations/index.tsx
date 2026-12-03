import ParamDateRange from "@/components/as-params/date-picker-range"
import ParamTabs from "@/components/as-params/tabs"
import DeleteModal from "@/components/custom/delete-modal"
import Modal from "@/components/custom/modal"
import { Badge } from "@/components/ui/badge"
import { DataTable } from "@/components/ui/datatable"
import { SETTINGS_PETROL_STATIONS } from "@/constants/api-endpoints"
import { useHasAction, useUser } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import axiosInstance from "@/services/axios-instance"
import { formatMoney } from "@/lib/format-money"
import { useGlobalStore } from "@/store/global-store"
import { useNavigate, useSearch } from "@tanstack/react-router"
import { toast } from "sonner"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import TableHeader from "../table-header"
import AddPetrolStationModal from "./add-petrol"
import VehicleFuelTable, { VEHICLE_FUEL } from "./vehicle-fuel"
import { PetrolReportPopover } from "./report-popover"
import { type PetrolStats, PetrolStatsGrid } from "./petrol-stats"
import { type FuelType, type PetrolStationRow, usePetrolStationColumns } from "./cols"
import type { ListResponse } from '@/types/others'
import type { UrlSearch } from "@/lib/router-search"


const PetrolStationsPage = () => {
    const { t } = useTranslation()
    const hasControl = useHasAction("settings_petrol_stations_control")
    const search = useSearch({ strict: false }) as UrlSearch
    const navigate = useNavigate()
    const { data: me } = useUser()
    const bankEnabled = !!me?.bank_enabled
    const tab =
        search.fuel === "diesel" || search.fuel === "vehicles" || search.fuel === "cash" ||
        (search.fuel === "bank" && bankEnabled) ?
            search.fuel
        :   "methane"
    const isCash = tab === "cash"
    const isBank = tab === "bank"
    const isMixed = isCash || isBank
    const fuel: FuelType = tab === "diesel" ? "diesel" : "methane"
    const { getData, setData } = useGlobalStore()
    const item = getData<PetrolStationRow>(SETTINGS_PETROL_STATIONS)
    const [isDownloading, setIsDownloading] = useState(false)
    const [reportOpen, setReportOpen] = useState(false)
    const [reportYear, setReportYear] = useState(new Date().getFullYear())

    const MONTHS = [
        [t("settings.common.month_short_1"), t("settings.common.month_short_2"), t("settings.common.month_short_3"), t("settings.common.month_short_4")],
        [t("settings.common.month_short_5"), t("settings.common.month_short_6"), t("settings.common.month_short_7"), t("settings.common.month_short_8")],
        [t("settings.common.month_short_9"), t("settings.common.month_short_10"), t("settings.common.month_short_11"), t("settings.common.month_short_12")],
    ]

    const handleMonthSelect = async (monthIdx: number) => {
        const now = new Date()
        const isFuture = reportYear > now.getFullYear() ||
            (reportYear === now.getFullYear() && monthIdx > now.getMonth())
        if (isFuture) {
            toast.warning(t("page.no_data_period"))
            return
        }
        const month = `${reportYear}-${String(monthIdx + 1).padStart(2, "0")}`
        setReportOpen(false)
        setIsDownloading(true)
        try {
            const response = await axiosInstance.get("petrol-stations/fuel-report/", {
                responseType: "blob",
                params: { month },
            })
            const blob = new Blob([response.data])
            const url = window.URL.createObjectURL(blob)
            const a = document.createElement("a")
            a.href = url
            a.download = `zapravka-${month}.xlsx`
            document.body.appendChild(a)
            a.click()
            a.remove()
            window.URL.revokeObjectURL(url)
        } finally {
            setIsDownloading(false)
        }
    }

    const { openModal: openDeleteModal } = useModal("delete")
    const { openModal: openCreateModal } = useModal("create")

    const { data, isLoading } = useGet<ListResponse<PetrolStationRow>>(
        SETTINGS_PETROL_STATIONS,
        {
            params: {
                search: search.petrol_search,
                page: search.page,
                page_size: search.page_size,
                ordering: search.ordering,
                fuel_type: isMixed ? undefined : fuel,
                is_cash: isCash,
                is_bank: bankEnabled ? isBank : undefined,
                from_date: search.from_date,
                to_date: search.to_date,
            },
        },
    )

    const { data: stats } = useGet<PetrolStats>(
        `${SETTINGS_PETROL_STATIONS}/stats`,
        {
            params: {
                search: search.petrol_search,
                fuel_type: isMixed ? undefined : fuel,
                is_cash: isCash,
                is_bank: bankEnabled ? isBank : undefined,
                from_date: search.from_date,
                to_date: search.to_date,
            },
        },
    )

    const countParams = { search: search.petrol_search, page_size: 1 }
    const { data: methaneCount } = useGet<ListResponse<PetrolStationRow>>(
        SETTINGS_PETROL_STATIONS,
        { params: { ...countParams, fuel_type: "methane", is_cash: false, is_bank: bankEnabled ? false : undefined } },
    )
    const { data: dieselCount } = useGet<ListResponse<PetrolStationRow>>(
        SETTINGS_PETROL_STATIONS,
        { params: { ...countParams, fuel_type: "diesel", is_cash: false, is_bank: bankEnabled ? false : undefined } },
    )
    const { data: cashCount } = useGet<ListResponse<PetrolStationRow>>(
        SETTINGS_PETROL_STATIONS,
        { params: { ...countParams, is_cash: true } },
    )
    const { data: bankCount } = useGet<ListResponse<PetrolStationRow>>(
        SETTINGS_PETROL_STATIONS,
        { params: { ...countParams, is_cash: false, is_bank: true }, enabled: bankEnabled },
    )
    const { data: vehicleFuelCount } = useGet<ListResponse<unknown>>(VEHICLE_FUEL, {
        params: { page_size: 1, from_date: search.from_date, to_date: search.to_date },
    })
    const tabLabel = (label: string, count?: number) => (
        <span className="flex items-center gap-2">
            {label}
            {count !== undefined && <Badge className="text-xs">{formatMoney(count)}</Badge>}
        </span>
    )

    const columns = usePetrolStationColumns(fuel)

    const handleEdit = (row: { original: PetrolStationRow }) => {
        setData(SETTINGS_PETROL_STATIONS, row.original)
        openCreateModal()
    }

    const handleDelete = (row: { original: PetrolStationRow }) => {
        if (row.original.is_cash) {
            toast.warning(t("settings.petrol.cash_no_delete"))
            return
        }
        setData(SETTINGS_PETROL_STATIONS, row.original)
        openDeleteModal()
    }

    return (
        <>
            <ParamTabs
                paramName="fuel"
                right={<ParamDateRange from="from_date" to="to_date" />}
                options={[
                    {
                        value: "methane",
                        label: tabLabel(t("settings.petrol.tab_methane"), methaneCount?.count),
                    },
                    {
                        value: "diesel",
                        label: tabLabel(t("settings.petrol.tab_diesel"), dieselCount?.count),
                    },
                    {
                        value: "cash",
                        label: tabLabel(t("settings.petrol.tab_cash"), cashCount?.count),
                    },
                    ...(bankEnabled ?
                        [{
                            value: "bank",
                            label: tabLabel(t("settings.petrol.tab_bank"), bankCount?.count),
                        }]
                    :   []),
                    {
                        value: "vehicles",
                        label: tabLabel(t("settings.petrol.tab_vehicles"), vehicleFuelCount?.count),
                    },
                ]}
            />
            {tab === "vehicles" ?
                <div className="mt-4">
                    <VehicleFuelTable />
                </div>
            :   <>
            <PetrolStatsGrid stats={stats} isMixed={isMixed} fuel={fuel} />
            <DataTable
                loading={isLoading}
                manualSorting
                columns={columns}
                data={data?.results}
                onDelete={hasControl && !isCash ? handleDelete : undefined}
                onEdit={hasControl && !isCash ? handleEdit : undefined}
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
                            open={reportOpen}
                            onOpenChange={setReportOpen}
                            year={reportYear}
                            setYear={setReportYear}
                            isDownloading={isDownloading}
                            months={MONTHS}
                            onSelect={handleMonthSelect}
                        />
                        }
                    />
                }
            />
            </>
            }
            <DeleteModal
                path={SETTINGS_PETROL_STATIONS}
                id={item?.id}
                refetchKeys={[
                    SETTINGS_PETROL_STATIONS,
                    `${SETTINGS_PETROL_STATIONS}/stats`,
                ]}
            />
            <Modal
                title={
                    item?.id ?
                        t("settings.petrol.edit_title")
                    :   t("settings.petrol.add_title")
                }
                modalKey="create"
                size="max-w-2xl"
            >
                <AddPetrolStationModal defaultFuel={fuel} isBank={isBank} />
            </Modal>
        </>
    )
}

export default PetrolStationsPage
