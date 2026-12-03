import { DataTable } from "@/components/ui/datatable"
import { ManagersTripsHead } from "./managers-trips-head"
import { ManagersTripsModals } from "./managers-trips-modals"
import { MoliyaDrawer } from "./moliya-drawer"
import { useManagersTrips } from "./use-managers-trips"

export default function ManagersTrips() {
    const m = useManagersTrips()
    const { t, data, isError, isNotFound } = m
    return (
        <>
            <DataTable
                loading={m.isLoading}
                numeration
                manualSorting
                data={data?.results}
                columns={m.cols}
                paginationProps={{
                    totalPages: data?.total_pages,
                    paramName: "page",
                    pageSizeParamName: "page_size",
                }}
                onRowClick={m.handleRowClick}
                head={
                    <ManagersTripsHead
                        t={t}
                        counts={[m.vehiclesCount?.count, data?.count]}
                        vehicleLabel={m.vehicleLabel}
                        hasControl={m.hasControl}
                        handleAdd={m.handleAdd}
                        addDisabled={!!m.hasOngoingTrip || isError || isNotFound}
                        isError={isError}
                        isNotFound={isNotFound}
                    />
                }
            />
            <ManagersTripsModals
                t={t}
                item={m.item}
                expenses={m.expenses?.results as never}
                finishTab={m.finishTab}
                setFinishTab={m.setFinishTab}
            />
            <MoliyaDrawer t={t} moliyaOpen={m.moliyaOpen} setMoliyaOpen={m.setMoliyaOpen} />
        </>
    )
}
