import { MANAGERS_CASHFLOW, MANAGERS_EXPENSES, MANAGERS_TRIPS, MANAGERS_VEHICLES, VEHICLES } from "@/constants/api-endpoints"
import { useHasAction } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { useGlobalStore } from "@/store/global-store"
import { useNavigate, useParams, useSearch } from "@tanstack/react-router"
import { useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { useColumnsManagersTrips } from "./cols"
import type { ExpensesManager } from "./create-expenses"
import { VEHICLE_ALERT_SETTINGS_MODAL } from "./vehicle-alert-settings"
import type { ListResponse } from '@/types/others'
import type { ManagerTrips, ManagerVehicles } from '@/types/managers'

export function useManagersTrips() {
    const { t } = useTranslation()
    const search = useSearch({ strict: false })
    const { setData, getData, clearKey } = useGlobalStore()
    const { openModal: createTripModal } = useModal(MANAGERS_TRIPS)
    useModal(`${MANAGERS_TRIPS}-finished`)
    const [finishTab, setFinishTab] = useState<"info" | "kassa">("info")
    useModal(MANAGERS_EXPENSES)
    useModal(VEHICLE_ALERT_SETTINGS_MODAL)
    const { openModal: deleteTrip } = useModal(`${MANAGERS_TRIPS}-delete`)
    const hasControl = useHasAction("manager_vehicles_control")
    const navigate = useNavigate()
    const { id } = useParams({ strict: false })
    const { name } = useSearch({ strict: false }) as Record<string, string | undefined>
    const { data: vehicle, error: vehicleError } = useGet<{ truck_number: string }>(
        `${VEHICLES}/${id}`,
        { enabled: !!id && !name, options: { retry: false } },
    )
    const vehicleLabel =
        name ||
        vehicle?.truck_number ||
        (vehicleError?.response?.status === 404 ? t("trips.managers_trips.vehicle_not_found") : "—")
    const { driver_id } = useSearch({ strict: false }) as Record<string, string | undefined>
    const { from_date, to_date, moliya_trip_id } = search as Record<string, string | undefined>
    const moliyaOpen = !!moliya_trip_id
    const setMoliyaOpen = (open: boolean) => {
        if (!open) {
            navigate({ search: (prev: Record<string, unknown>) => { const { moliya_trip_id: _omit, ...rest } = prev; return rest } } as never)
        }
    }
    const { data, isLoading, isError, error } = useGet<ListResponse<ManagerTrips>>(
        MANAGERS_TRIPS,
        {
            options: { retry: false, refetchOnMount: "always" },
            params: {
                ...(driver_id ? { driver_id } : { vehicle: id }),
                ...(from_date ? { from_date } : {}),
                ...(to_date ? { to_date } : {}),
                page_size: search.page_size,
                page: search.page,
                ordering: (search as Record<string, string | undefined>).ordering,
            },
        },
    )
    const { data: vehiclesCount } = useGet<ListResponse<ManagerVehicles>>(MANAGERS_VEHICLES, { params: { page_size: 1 } })
    const isNotFound =
        vehicleError?.response?.status === 404 ||
        (isError && [400, 404].includes(error?.response?.status as number))
    const currentItem = getData<{ id?: number | undefined }>("expense-id")
    const { data: expenses } = useGet<ListResponse<ExpensesManager>>(MANAGERS_CASHFLOW, {
        params: {
            trip: currentItem?.id,
            page_size: search.page_size,
            page: search.page,
        },
        enabled: !!currentItem?.id,
    })

    const item = getData<ManagerTrips>(MANAGERS_TRIPS)
    const handleRowClick = (item: ManagerTrips) => {
        setData("manager-trips", item)
        setData("manager-trips-vehicle-id", id)
        const tripId = item?.id
        if (!tripId) return
        navigate({
            to: "/manager-trips/manager-reys/$id",
            params: { id: tripId.toString() },
            search: {
                name: [item?.vehicle_number, item?.driver_name].filter(Boolean).join(" - "),
            } as never,
        })
    }
    const handleEdit = (item: ManagerTrips) => {
        setData(MANAGERS_TRIPS, item)
        createTripModal()
    }
    const handleDelete = (item: ManagerTrips) => {
        setData(MANAGERS_TRIPS, item)
        deleteTrip()
    }

    const hasOngoingTrip = useMemo(
        () => data?.results?.some((t: ManagerTrips) => !t.end),
        [data?.results],
    )

    const { create_trip: createTripParam, driver: presetDriver } = search as Record<string, string | undefined>
    useEffect(() => {
        if (!createTripParam || isLoading) return
        if (hasControl && !hasOngoingTrip && !isError && !isNotFound) {
            if (presetDriver) setData(MANAGERS_TRIPS, { driver: Number(presetDriver) })
            else clearKey(MANAGERS_TRIPS)
            createTripModal()
        }
        navigate({
            search: (prev: Record<string, unknown>) => {
                const { create_trip: _c, driver: _d, ...rest } = prev
                return rest
            },
            replace: true,
        } as never)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- ?create_trip parametri bir marta iste'mol qilinadi (createTripParam/isLoading gate); qolgan qiymatlar qo'shilsa param tozalangach modal qayta ochilishi mumkin
    }, [createTripParam, isLoading])

    const handleAdd = () => {
        clearKey(MANAGERS_TRIPS)
        createTripModal()
    }
    const handleMoliya = (item: ManagerTrips) => {
        setData(`${MANAGERS_TRIPS}-moliya`, item)
        navigate({ search: (prev: Record<string, unknown>) => ({ ...prev, moliya_trip_id: item.id }) } as never)
    }
    const cols = useColumnsManagersTrips({
        onMoliya: handleMoliya,
        onEdit: handleEdit,
        onDelete: handleDelete,
    })
    return {
        t, isLoading, isError, isNotFound, data, vehiclesCount, vehicleLabel, hasControl, hasOngoingTrip,
        item, expenses, cols, finishTab, setFinishTab, moliyaOpen, setMoliyaOpen, handleRowClick, handleAdd,
    }
}
