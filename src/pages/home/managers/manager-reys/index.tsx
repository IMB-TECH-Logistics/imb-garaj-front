import DeleteModal from "@/components/custom/delete-modal"
import Modal from "@/components/custom/modal"
import { InlineBreadcrumb } from "@/components/header/breadcrumbs"
import { DataTable } from "@/components/ui/datatable"
import {
    MANAGERS_ORDERS,
    MANAGERS_TRIPS,
    MANAGERS_VEHICLES,
} from "@/constants/api-endpoints"
import { useHasAction } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { useGlobalStore } from "@/store/global-store"
import { useParams, useSearch } from "@tanstack/react-router"
import { ReysApproveButton, ReysHeadActions, ReysMoveButton } from "./reys-row-actions"
import { useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { useColumnsManagersOrders } from "./cols"
import ApproveTripModal, { APPROVE_TRIP_MODAL_KEY } from "./approve-trip-modal"
import MoveTripModal, { MOVE_TRIP_MODAL_KEY } from "./move-trip-modal"
import AddTripOrders from "./create-reys"
import ReysFilters, { REYS_FILTER_KEYS, REYS_KIND_PARAMS } from "./reys-filters"
import AdvanceBadge from "../managers-trips/advance-badge"
import TripFuelSummary, { type TripFuel } from "./trip-fuel-summary"
import EmptyLegPayModal, { EMPTY_LEG_PAY_MODAL_KEY, type EmptyLeg } from "./empty-leg-pay-modal"
import ExtraPayModal, { EXTRA_PAY_MODAL_KEY, type ExtraPayTarget } from "./extra-pay-modal"
import {
    GPS_REBUILD_MODAL_KEY,
    GPS_SEQUENCE_MODAL_KEY,
    GpsRebuildModal,
    GpsSequenceModal,
    isSwappable,
    LOGISTICS_IMPORT_MODAL_KEY,
    LogisticsImportModal,
    SwapArrows,
    useSwapOrders,
} from "./reys-order-tools"
import type { ListResponse } from '@/types/others'
import type { ManagerOrders, ManagerTrips, ManagerVehicles } from '@/types/managers'
import { buildReysRows, isVirtualRow, type GarageVisit } from "./reys-rows"
import { ReysPreviewDialog } from "./reys-preview-dialog"

export default function ManagerReys() {
    const { t } = useTranslation()
    const search = useSearch({ strict: false })
    const { name } = search as { name?: string | undefined }
    const { openModal: openTripModal } = useModal(MANAGERS_ORDERS)
    const { openModal: deleteModal } = useModal(`${MANAGERS_ORDERS}-delete`)
    const { setData, getData, clearKey } = useGlobalStore()
    const { id } = useParams({ strict: false })
    const tripId = id && id !== "all" ? id : undefined
    const { data: trip, error: tripError } = useGet<{
        driver_name: string | null
        vehicle_number: string | null
        vehicle?: number | undefined
        pending_advance?: number | null | undefined
        rejected_advance?: { amount: number; reason: string | null } | null | undefined
        cash_closed?: boolean | undefined
    }>(`${MANAGERS_TRIPS}/${tripId}`, {
        enabled: !!tripId,
        options: { retry: false, refetchOnMount: "always" },
    })
    useEffect(() => {
        if (trip?.vehicle) {
            setData("manager-trips-vehicle-id", trip.vehicle)
        }
    }, [trip?.vehicle, setData])
    const tripLabel =
        name ||
        (id === "all" ? t("reys_bulk.all_label") : null) ||
        [trip?.vehicle_number, trip?.driver_name].filter(Boolean).join(" - ") ||
        (tripError?.response?.status === 404 ? t("trips.reys_page.not_found") : "—")
    const crumbVehicle = trip?.vehicle ?? getData<number | string>("manager-trips-vehicle-id")
    const { data: vehiclesCount } = useGet<ListResponse<ManagerVehicles>>(MANAGERS_VEHICLES, { params: { page_size: 1 } })
    const { data: tripsCount } = useGet<ListResponse<ManagerTrips>>(MANAGERS_TRIPS, {
        params: { vehicle: crumbVehicle, page_size: 1 },
        enabled: !!crumbVehicle,
    })
    const currentSelected = getData<{ id?: number | undefined }>(MANAGERS_ORDERS)
    const kind = (search as Record<string, unknown>).kind as string | undefined
    const { data } = useGet<ListResponse<ManagerOrders>>(`${MANAGERS_ORDERS}`, {
        options: { refetchOnMount: "always" },
        params: {
            trip: tripId,
            page_size: search.page_size,
            page: search.page,
            ordering: search.ordering,
            ...Object.fromEntries(
                REYS_FILTER_KEYS.filter((key) => key !== "kind").map((key) => [key, (search as Record<string, unknown>)[key]]),
            ),
            ...(kind ? REYS_KIND_PARAMS[kind] : {}),
        },
    })
    const { data: reysCount } = useGet<ListResponse<ManagerOrders>>(`${MANAGERS_ORDERS}`, {
        params: { trip: tripId, page_size: 1, activity: REYS_KIND_PARAMS.reys!.activity },
        enabled: !!tripId,
    })
    const canEditOrder = useHasAction("manager_flights_edit_control")
    const canDeleteOrder = useHasAction("manager_flights_delete_control")
    const hasControl = useHasAction("manager_vehicles_control")
    const locked = !!trip?.cash_closed
    const lockedTitle = locked ? t("trips.reys_cols.trip_locked") : undefined
    const [approveOrder, setApproveOrder] = useState<ManagerOrders | null>(null)
    const { openModal: openApproveModal } = useModal(APPROVE_TRIP_MODAL_KEY)
    const [moveOrder, setMoveOrder] = useState<ManagerOrders | null>(null)
    const { openModal: openMoveModal } = useModal(MOVE_TRIP_MODAL_KEY)
    const canReorder = useHasAction("manager_flights_control")
    const { openModal: openGpsSequence } = useModal(GPS_SEQUENCE_MODAL_KEY)
    const { openModal: openGpsRebuild } = useModal(GPS_REBUILD_MODAL_KEY)
    const { openModal: openLogisticsImport } = useModal(LOGISTICS_IMPORT_MODAL_KEY)
    const { swap, isPending: swapping } = useSwapOrders(tripId)

    const [previewImages, setPreviewImages] = useState<{ id: number; image: string }[]>([])
    const [previewIndex, setPreviewIndex] = useState<number | null>(null)

    const [payLeg, setPayLeg] = useState<EmptyLeg | null>(null)
    const { openModal: openPayModal } = useModal(EMPTY_LEG_PAY_MODAL_KEY)
    const [extraPay, setExtraPay] = useState<ExtraPayTarget | null>(null)
    const { openModal: openExtraPayModal } = useModal(EXTRA_PAY_MODAL_KEY)

    const cols = useColumnsManagersOrders({
        canEditPoints: canEditOrder,
        vehicleId: trip?.vehicle,
        onLegPay: hasControl
            ? (leg) => {
                  setPayLeg(leg)
                  openPayModal()
              }
            : undefined,
        onExtraPay: hasControl
            ? (target) => {
                  setExtraPay(target)
                  openExtraPayModal()
              }
            : undefined,
        onImageClick: (images) => {
            setPreviewImages(images)
            setPreviewIndex(0)
        },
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

    const { data: allLegs } = useGet<EmptyLeg[]>(`${MANAGERS_TRIPS}/${tripId}/empty-legs`, { enabled: !!tripId })
    const legs = useMemo(() => allLegs?.filter((l) => l.kind !== "to_garage"), [allLegs])
    const backLegs = useMemo(() => allLegs?.filter((l) => l.kind === "to_garage") ?? [], [allLegs])
    const { data: fuel } = useGet<TripFuel>(`${MANAGERS_TRIPS}/${tripId}/fuel`, { enabled: !!tripId })
    const { data: garageVisits } = useGet<GarageVisit[]>(`${MANAGERS_TRIPS}/${tripId}/garage-visits`, { enabled: !!tripId })
    const rows = useMemo(
        () => buildReysRows({ data, legs, backLegs, garageVisits, search, kind, t }),
        [data, legs, backLegs, garageVisits, search, kind, t],
    )
    const neighbours = useMemo(() => {
        const list = rows.filter(isSwappable)
        const map = new Map<number, { up?: ManagerOrders | undefined; down?: ManagerOrders | undefined }>()
        list.forEach((r, i) => map.set(r.id, { up: list[i - 1], down: list[i + 1] }))
        return map
    }, [rows])
    const swapCell = (order: ManagerOrders) => {
        const near = canReorder && tripId && !kind ? neighbours.get(order.id) : undefined
        if (!near) return null
        return (
            <SwapArrows
                disabled={locked || swapping}
                title={lockedTitle}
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
                              isVirtualRow(order) ? null
                              : !hasControl ? swapCell(order)
                              : order.trip_confirmed === false ? (
                                  <ReysApproveButton
                                      order={order}
                                      locked={locked}
                                      lockedTitle={lockedTitle}
                                      onApprove={(o) => {
                                          setApproveOrder(o)
                                          openApproveModal()
                                      }}
                                  />
                              ) : (
                                  <span className="inline-flex items-center gap-2">
                                  <ReysMoveButton
                                      order={order}
                                      locked={locked}
                                      lockedTitle={lockedTitle}
                                      onMove={(o) => {
                                          setMoveOrder(o)
                                          openMoveModal()
                                      }}
                                  />
                                  {swapCell(order)}
                                  </span>
                              )
                        : undefined
                }
                head={
                    <div className="mb-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <InlineBreadcrumb
                                counts={[vehiclesCount?.count, tripsCount?.count, tripId ? reysCount?.count : data?.count]}
                                trailing={<span>{tripLabel}</span>}
                            />
                            <ReysFilters
                                trailing={
                                    hasControl && tripId ? (
                                        <ReysHeadActions
                                            canReorder={canReorder}
                                            locked={locked}
                                            lockedTitle={lockedTitle}
                                            openGpsSequence={openGpsSequence}
                                            openGpsRebuild={openGpsRebuild}
                                            openLogisticsImport={openLogisticsImport}
                                            handleAdd={handleAdd}
                                        />
                                    ) : null
                                }
                            />
                        </div>
                        {fuel && <TripFuelSummary fuel={fuel} />}
                        {(trip?.pending_advance || trip?.rejected_advance) && (
                            <div className="mt-2">
                                <AdvanceBadge pending={trip?.pending_advance} rejected={trip?.rejected_advance} />
                            </div>
                        )}
                    </div>
                }
            />

            <Modal
                modalKey={MANAGERS_ORDERS}
                title={
                    currentSelected?.id ? t("trips.reys_page.edit_trip") : t("trips.reys_page.add_trip")
                }
            >
                <AddTripOrders />
            </Modal>

            <ApproveTripModal order={approveOrder} />
            <MoveTripModal order={moveOrder} vehicle={trip?.vehicle} />

            <GpsSequenceModal tripId={tripId} />
            <GpsRebuildModal tripId={tripId} />
            <LogisticsImportModal tripId={tripId} />
            <EmptyLegPayModal leg={payLeg} />
            <ExtraPayModal target={extraPay} />

            <DeleteModal
                path={MANAGERS_ORDERS}
                modalKey={`${MANAGERS_ORDERS}-delete`}
                id={currentSelected?.id}
            />

            <ReysPreviewDialog previewImages={previewImages} previewIndex={previewIndex} setPreviewIndex={setPreviewIndex} />
        </>
    )
}
