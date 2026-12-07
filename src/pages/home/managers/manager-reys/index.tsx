import { DataTable } from "@/components/ui/datatable"
import { MANAGERS_ORDERS } from "@/constants/api-endpoints"
import { useHasAction } from "@/constants/useUser"
import { useModal } from "@/hooks/useModal"
import { useGlobalStore } from "@/store/global-store"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import type { ManagerOrders } from "@/types/managers"
import { useReysCols } from "./use-reys-cols"
import { APPROVE_TRIP_MODAL_KEY } from "./approve-trip-modal"
import { MOVE_TRIP_MODAL_KEY } from "./move-trip-modal"
import { GPS_MARK_MODAL_KEY } from "./gps-mark-modal"
import { GPS_REBUILD_MODAL_KEY, LOGISTICS_IMPORT_MODAL_KEY, SwapArrows, useSwapOrders } from "./reys-order-tools"
import { reysRowAction } from "./reys-row-actions"
import { ReysHead } from "./reys-head"
import { ReysModals } from "./reys-modals"
import { isVirtualRow } from "./reys-rows"
import { useReysData } from "./use-reys-data"

export default function ManagerReys() {
    const { t } = useTranslation()
    const { openModal: openTripModal } = useModal(MANAGERS_ORDERS)
    const { openModal: deleteModal } = useModal(`${MANAGERS_ORDERS}-delete`)
    const { setData, getData, clearKey } = useGlobalStore()
    const { tripId, kind, trip, tripLabel, data, fuel, rows, neighbours, counts } = useReysData()
    const currentSelected = getData<{ id?: number | undefined }>(MANAGERS_ORDERS)
    const canEditOrder = useHasAction("manager_flights_edit_control")
    const canDeleteOrder = useHasAction("manager_flights_delete_control")
    const hasControl = useHasAction("manager_vehicles_control")
    const locked = !!trip?.cash_closed
    const lockedTitle = locked ? t("trips.reys_cols.trip_locked") : undefined
    const [approveOrder, setApproveOrder] = useState<ManagerOrders | null>(null)
    const { openModal: openApproveModal } = useModal(APPROVE_TRIP_MODAL_KEY)
    const [moveOrder, setMoveOrder] = useState<ManagerOrders | null>(null)
    const [markOrder, setMarkOrder] = useState<ManagerOrders | null>(null)
    const { openModal: openGpsMark } = useModal(GPS_MARK_MODAL_KEY)
    const { openModal: openMoveModal } = useModal(MOVE_TRIP_MODAL_KEY)
    const canReorder = useHasAction("manager_flights_control")
    const { openModal: openGpsRebuild } = useModal(GPS_REBUILD_MODAL_KEY)
    const { openModal: openLogisticsImport } = useModal(LOGISTICS_IMPORT_MODAL_KEY)
    const { swap, isPending: swapping } = useSwapOrders(tripId)

    const { cols, payLeg, extraPay, previewImages, previewIndex, setPreviewIndex } = useReysCols({
        canEditOrder,
        hasControl,
        vehicleId: trip?.vehicle,
        locked,
    })

    const handleEdit = (value: ManagerOrders) => {
        setData(MANAGERS_ORDERS, value)
        openTripModal()
    }
    const handleDelete = (value: ManagerOrders) => {
        setData(MANAGERS_ORDERS, value)
        deleteModal()
    }
    const swapCell = (order: ManagerOrders) => {
        const near = canReorder && tripId && !kind ? neighbours.get(order.id) : undefined
        if (!near) return null
        return (
            <SwapArrows
                disabled={swapping}
                onUp={near.up ? () => swap(order, near.up) : undefined}
                onDown={near.down ? () => swap(order, near.down) : undefined}
            />
        )
    }
    const handleAdd = () => {
        clearKey(MANAGERS_ORDERS)
        openTripModal()
    }
    return (
        <>
            <DataTable
                columns={cols}
                data={rows}
                isRowLocked={(r: ManagerOrders) => isVirtualRow(r)}
                rowColor={(r: ManagerOrders) => (isVirtualRow(r) ? "text-muted-foreground italic" : "")}
                manualSorting
                stickyActions
                numeration
                paginationProps={{
                    totalPages: data?.total_pages,
                    paramName: "page",
                    pageSizeParamName: "page_size",
                }}
                actionsDisabled={locked}
                actionsDisabledTitle={lockedTitle}
                onDelete={canDeleteOrder ? (row) => handleDelete(row.original) : undefined}
                onEdit={canEditOrder ? (row) => handleEdit(row.original) : undefined}
                rowEditDisabledTitle={(row) => (row.is_integration ? t("trips.reys_cols.logistics_locked") : undefined)}
                rowAction={
                    hasControl || canReorder
                        ? (order) =>
                              reysRowAction({
                                  order,
                                  hasControl,
                                  locked,
                                  lockedTitle,
                                  swapCell,
                                  onApprove: (o) => {
                                      setApproveOrder(o)
                                      openApproveModal()
                                  },
                                  onMove: (o) => {
                                      setMoveOrder(o)
                                      openMoveModal()
                                  },
                                  onMark: (o) => {
                                      setMarkOrder(o)
                                      openGpsMark()
                                  },
                              })
                        : undefined
                }
                head={
                    <ReysHead
                        counts={counts}
                        tripLabel={tripLabel}
                        showActions={!!(hasControl && tripId)}
                        trip={trip}
                        fuel={fuel}
                        canReorder={canReorder}
                        locked={locked}
                        lockedTitle={lockedTitle}
                        openGpsRebuild={openGpsRebuild}
                        openLogisticsImport={openLogisticsImport}
                        handleAdd={handleAdd}
                    />
                }
            />
            <ReysModals
                currentId={currentSelected?.id}
                approveOrder={approveOrder}
                moveOrder={moveOrder}
                markOrder={markOrder}
                vehicle={trip?.vehicle}
                tripId={tripId}
                payLeg={payLeg}
                extraPay={extraPay}
                previewImages={previewImages}
                previewIndex={previewIndex}
                setPreviewIndex={setPreviewIndex}
            />
        </>
    )
}
