import { ChevronRight } from "lucide-react"
import { ParamCombobox } from "@/components/as-params/combobox"
import ParamInput from "@/components/as-params/input"
import { Badge } from "@/components/ui/badge"
import { DataTable } from "@/components/ui/datatable"
import { MANAGERS_NO_LOCATION, MANAGERS_ORDERS, MANAGERS_TRIPS, MANAGERS_VEHICLES } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { formatMoney } from "@/lib/format-money"
import { useGlobalStore } from "@/store/global-store"
import { useNavigate, useSearch } from "@tanstack/react-router"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { useColumnsManagersVehicles } from "./cols"
import VehicleLocationDialog from "./vehicle-location-dialog"
import NoLocationBadge from "./no-location-badge"
import type { ListResponse } from '@/types/others'
import type { ManagerOrders, ManagerTrips, ManagerVehicles } from '@/types/managers'
export default function Managers() {
    const { t } = useTranslation()
    const search = useSearch({strict:false})
    const { setData } = useGlobalStore()
    const [locationVehicle, setLocationVehicle] = useState<ManagerVehicles | null>(null)
    const cols = useColumnsManagersVehicles(setLocationVehicle)
    const { data, isLoading } =
        useGet<ListResponse<ManagerVehicles>>(MANAGERS_VEHICLES,{
            params:{
                page_size:search.page_size,
                page:search.page,
                search:search.search,
                state:(search as Record<string, string | undefined>).state,
                ordering:(search as Record<string, string | undefined>).ordering ?? "pending_orders",
            }
        })
    const { data: tripsTotal } = useGet<ListResponse<ManagerTrips>>(MANAGERS_TRIPS, { params: { page_size: 1 } })
    const { data: ordersTotal } = useGet<ListResponse<ManagerOrders>>(MANAGERS_ORDERS, { params: { page_size: 1 } })
    const { data: noLocation } = useGet<{ count: number }>(MANAGERS_NO_LOCATION)
    const totals: [string, number | undefined][] = [
        [t("trips.managers.transports"), data?.count],
        [t("page.turnovers"), tripsTotal?.count],
        [t("page.trips"), ordersTotal?.count],
    ]
    const stateOptions = [
        { id: "reys", name: t("trips.managers.on_trip") },
        { id: "garaj", name: t("status.in_garage") },
        { id: "remont", name: t("status.repair") },
        { id: "prastoy", name: t("status.idle_stop") },
        { id: "navbat", name: t("status.in_queue") },
        { id: "bosh", name: t("trips.managers.state_free") },
        { id: "idle", name: t("trips.managers.state_idle") },
    ]
    const navigate = useNavigate()

    const handleRowClick = (item: ManagerVehicles) => {
        setData(MANAGERS_VEHICLES, item)
        const id = item?.id
        if (!id) return
        navigate({
            to: "/manager-trips/$id",
            params: { id: id.toString() },
            search:{
                name:item?.truck_number 
            } as never
        })
    }

    return (
        <>
            <DataTable
                loading={isLoading}
                manualSorting
                numeration
                data={data?.results}
                columns={cols}
                paginationProps={{
                    paramName:"page",
                    pageSizeParamName:"page_size",
                    totalPages:data?.total_pages
                }}
                onRowClick={handleRowClick}
                head={
                    <div className="p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
                                {totals.map(([label, value], i) => (
                                    <div key={label} className="flex items-center gap-2">
                                        {i > 0 && <ChevronRight size={16} className="text-muted-foreground" />}
                                        <div className="flex items-center gap-1.5">
                                            {i === 0 ? <h1 className="text-base font-medium">{label}</h1> : <span className="text-base text-muted-foreground">{label}</span>}
                                            {value != null && <Badge>{formatMoney(value)}</Badge>}
                                        </div>
                                    </div>
                                ))}
                                {!!noLocation?.count && (
                                    <div className="flex items-center gap-1.5 sm:ml-2">
                                        <span className="text-base text-muted-foreground">{t("table.no_location_trips")}</span>
                                        <NoLocationBadge count={noLocation.count} />
                                    </div>
                                )}
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <ParamCombobox
                                    paramName="state"
                                    options={stateOptions}
                                    label={t("trips.managers.state")}
                                    isSearch={false}
                                    asloClear={["page"]}
                                    addButtonProps={{ className: "!h-9 min-w-44 justify-between !bg-background dark:!bg-secondary" }}
                                />
                                <ParamInput
                                    searchKey="search"
                                    placeholder={t("actions.search")}
                                    wrapperClassName="!h-9 !w-44 sm:!w-60 shrink-0"
                                    className="!h-9 text-sm"
                                />
                            </div>
                        </div>
                    </div>
                }
            />
            <VehicleLocationDialog vehicle={locationVehicle} onClose={() => setLocationVehicle(null)} />
        </>
    )
}
