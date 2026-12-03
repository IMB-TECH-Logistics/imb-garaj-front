import DeleteModal from "@/components/custom/delete-modal"
import Modal from "@/components/custom/modal"
import { SETTINGS_PETROL_STATIONS } from "@/constants/api-endpoints"
import { useHasAction, useUser } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { useGlobalStore } from "@/store/global-store"
import { useSearch } from "@tanstack/react-router"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import AddPetrolStationModal from "./add-petrol"
import VehicleFuelTable from "./vehicle-fuel"
import { type PetrolStats } from "./petrol-stats"
import { type FuelType, type PetrolStationRow } from "./cols"
import { PetrolTabs } from "./petrol-tabs"
import { PetrolStationTable } from "./petrol-station-table"
import { usePetrolReport } from "./use-petrol-report"
import { usePetrolTabCounts } from "./use-petrol-tab-counts"
import type { ListResponse } from '@/types/others'
import type { UrlSearch } from "@/lib/router-search"

const PetrolStationsPage = () => {
    const { t } = useTranslation()
    const hasControl = useHasAction("settings_petrol_stations_control")
    const search = useSearch({ strict: false }) as UrlSearch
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
    const report = usePetrolReport()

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

    const counts = usePetrolTabCounts(search, bankEnabled)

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
            <PetrolTabs bankEnabled={bankEnabled} counts={counts} />
            {tab === "vehicles" ?
                <div className="mt-4">
                    <VehicleFuelTable />
                </div>
            :   <PetrolStationTable
                    stats={stats}
                    isMixed={isMixed}
                    isCash={isCash}
                    fuel={fuel}
                    hasControl={hasControl}
                    isLoading={isLoading}
                    data={data}
                    report={report}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                />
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
