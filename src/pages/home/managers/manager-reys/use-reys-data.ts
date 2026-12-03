import { MANAGERS_ORDERS, MANAGERS_TRIPS, MANAGERS_VEHICLES } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { useGlobalStore } from "@/store/global-store"
import { useParams, useSearch } from "@tanstack/react-router"
import { useEffect, useMemo } from "react"
import { useTranslation } from "react-i18next"
import type { ListResponse } from "@/types/others"
import type { ManagerOrders, ManagerTrips, ManagerVehicles } from "@/types/managers"
import type { EmptyLeg } from "./empty-leg-pay-modal"
import { REYS_FILTER_KEYS, REYS_KIND_PARAMS } from "./reys-filters"
import { isSwappable } from "./reys-order-tools"
import { buildReysRows, type GarageVisit } from "./reys-rows"
import type { TripFuel } from "./trip-fuel-summary"

type TripInfo = {
    driver_name: string | null
    vehicle_number: string | null
    vehicle?: number | undefined
    pending_advance?: number | null | undefined
    rejected_advance?: { amount: number; reason: string | null } | null | undefined
    cash_closed?: boolean | undefined
}

export function useReysData() {
    const { t } = useTranslation()
    const search = useSearch({ strict: false })
    const { name } = search as { name?: string | undefined }
    const { setData, getData } = useGlobalStore()
    const { id } = useParams({ strict: false })
    const tripId = id && id !== "all" ? id : undefined
    const { data: trip, error: tripError } = useGet<TripInfo>(`${MANAGERS_TRIPS}/${tripId}`, {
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
    const { data: allLegs } = useGet<EmptyLeg[]>(`${MANAGERS_TRIPS}/${tripId}/empty-legs`, { enabled: !!tripId })
    const backLegs = useMemo(() => allLegs?.filter((l) => l.kind === "to_garage") ?? [], [allLegs])
    const legs = useMemo(() => allLegs?.filter((l) => l.kind !== "to_garage"), [allLegs])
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
    const counts = [vehiclesCount?.count, tripsCount?.count, tripId ? reysCount?.count : data?.count]
    return { tripId, kind, trip, tripLabel, data, fuel, rows, neighbours, counts }
}
