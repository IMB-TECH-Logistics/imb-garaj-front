import { COMMON_DIRECTIONS, SETTINGS_SELECTABLE_CLIENT, VEHICLES, SETTINGS_SELECTABLE_REGION, SETTINGS_SELECTABLE_CARGO_TYPE } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { useEffect, useMemo, useRef } from "react"
import type { UseFormSetValue } from "react-hook-form"
import type { TFunction } from "i18next"
import type { ReysOrder } from "./cols"
import { Direction, Vehicle, Client, ReysFormValues, withCurrent } from "./edit-reys-parts"
import type { ListResponse } from '@/types/others'

/** Spravochniklar (useGet), joriy qiymat bilan to'ldirilgan ro'yxatlar va mashinani oldindan tanlash. */
export const useEditReysLookups = (
    current: ReysOrder | undefined,
    setValue: UseFormSetValue<ReysFormValues>,
    t: TFunction,
) => {
    useGet<ListResponse<Direction>>(
        COMMON_DIRECTIONS,
        { params: { page_size: 10000 } },
    )

    const { data: clientsData } = useGet<Client[]>(SETTINGS_SELECTABLE_CLIENT, {
        params: { model_name: "client" },
    })

    const { data: vehiclesData } = useGet<ListResponse<Vehicle>>(VEHICLES, {
        params: { page_size: 10000 },
    })

    const { data: regionsData } = useGet<{ id: number; name: string }[]>(
        SETTINGS_SELECTABLE_REGION,
    )

    const { data: cargoTypesReference } = useGet<{ id: number; name: string }[]>(
        SETTINGS_SELECTABLE_CARGO_TYPE,
        { params: { model_name: "cargo-type" } },
    )

    const loadsData = useMemo(
        () => withCurrent(regionsData ?? [], current?.loading, current?.loading_name, t("fin.edit_reys.deleted_suffix")),
        [regionsData, current?.loading, current?.loading_name, t],
    )

    const unloadsData = useMemo(
        () => withCurrent(regionsData ?? [], current?.unloading, current?.unloading_name, t("fin.edit_reys.deleted_suffix")),
        [regionsData, current?.unloading, current?.unloading_name, t],
    )

    const cargoTypesData = useMemo(
        () =>
            withCurrent(
                cargoTypesReference ?? [],
                current?.cargo_type,
                current?.cargo_type_name,
                t("fin.edit_reys.deleted_suffix"),
            ),
        [cargoTypesReference, current?.cargo_type, current?.cargo_type_name, t],
    )

    const vehicleOptions = useMemo(
        () =>
            (vehiclesData?.results ?? []).map((v) => ({
                id: v.id,
                label:
                    v.truck_type_name ?
                        `${v.truck_number} — ${v.truck_type_name}`
                    :   v.truck_number,
            })),
        [vehiclesData],
    )

    const vehiclePrefilledRef = useRef(false)
    useEffect(() => {
        if (vehiclePrefilledRef.current) return
        const list = vehiclesData?.results
        if (!list?.length) return
        if (current?.truck_number) {
            const match = list.find(
                (v) => v.truck_number === current.truck_number,
            )
            if (match) setValue("vehicle", match.id)
        }
        vehiclePrefilledRef.current = true
    }, [vehiclesData, current?.truck_number, setValue])

    return { clientsData, loadsData, unloadsData, cargoTypesData, vehicleOptions }
}
