import { SETTINGS_SELECTABLE_REGION } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { useMemo } from "react"
import { useTranslation } from "react-i18next"
import { distinctOptions, type Direction } from "./create-reys-options"

type Pick1 = number | string | null | undefined

interface ReysDirectionsArgs {
    directionsResponse: { results?: Direction[] | undefined } | undefined
    cargoTypesResponse: { results?: { id: number; name: string }[] | undefined } | undefined
    isNaqd: boolean
    clientValue: Pick1
    loadingValue: Pick1
    unloadingValue: Pick1
    cargoTypeValue: Pick1
    directionValue: Pick1
}

export const useReysDirections = ({
    directionsResponse,
    cargoTypesResponse,
    isNaqd,
    clientValue,
    loadingValue,
    unloadingValue,
    cargoTypeValue,
    directionValue,
}: ReysDirectionsArgs) => {
    const { t } = useTranslation()
    const directions = useMemo(() => {
        const all = directionsResponse?.results ?? []
        if (isNaqd || !clientValue) return all
        return all.filter((d) => d.owner === Number(clientValue))
    }, [directionsResponse, isNaqd, clientValue])

    const { data: allPlaces } = useGet<{ id: number; name: string }[]>(
        SETTINGS_SELECTABLE_REGION,
        { enabled: isNaqd },
    )
    const naqdPlaces = useMemo(
        () =>
            [...(allPlaces ?? [])].sort((a, b) => a.name.localeCompare(b.name)),
        [allPlaces],
    )

    const loadsData = useMemo(() => {
        if (isNaqd && allPlaces) return naqdPlaces
        return distinctOptions(directions, (d) => ({
            id: d.load,
            name: d.load_name,
        }))
    }, [directions, isNaqd, allPlaces, naqdPlaces])

    const unloadsData = useMemo(() => {
        if (isNaqd) {
            if (allPlaces) return naqdPlaces
            return distinctOptions(directions, (d) => ({
                id: d.unload,
                name: d.unload_name,
            }))
        }
        if (!loadingValue) return []
        const rows = directions.filter((d) => d.load === Number(loadingValue))
        return distinctOptions(rows, (d) => ({
            id: d.unload,
            name: d.unload_name,
        }))
    }, [directions, loadingValue, isNaqd, allPlaces, naqdPlaces])

    const cargoTypesData = useMemo(() => {
        const all = cargoTypesResponse?.results ?? []
        return [{ id: 0, name: t("status.empty") }, ...all]
    }, [cargoTypesResponse, t])

    const matchedDirection = useMemo(() => {
        if (!loadingValue || !unloadingValue) return undefined
        const cargoId = Number(cargoTypeValue)
        if (directionValue) {
            const selected = directions.find(
                (d) =>
                    d.id === Number(directionValue) &&
                    d.load === Number(loadingValue) &&
                    d.unload === Number(unloadingValue) &&
                    (!cargoId || d.cargo_type === cargoId),
            )
            if (selected) return selected
        }
        if (cargoId) {
            const exact = directions.find(
                (d) =>
                    d.load === Number(loadingValue) &&
                    d.unload === Number(unloadingValue) &&
                    d.cargo_type === cargoId,
            )
            if (exact) return exact
        }
        return directions.find(
            (d) =>
                d.load === Number(loadingValue) &&
                d.unload === Number(unloadingValue),
        )
    }, [
        directions,
        loadingValue,
        unloadingValue,
        cargoTypeValue,
        directionValue,
    ])

    const directionOptions = useMemo(() => {
        if (!loadingValue || !unloadingValue) return []
        const cargoId = Number(cargoTypeValue)
        return directions
            .filter(
                (d) =>
                    d.load === Number(loadingValue) &&
                    d.unload === Number(unloadingValue) &&
                    (!cargoId || d.cargo_type === cargoId),
            )
            .map((d) => ({
                id: d.id,
                name: [
                    d.cargo_type_name,
                    `${d.load_place_display || d.load_name} -> ${d.unload_place_display || d.unload_name}`,
                    d.no_price ? t("form.no_price") : null,
                ]
                    .filter(Boolean)
                    .join(" | "),
            }))
    }, [directions, loadingValue, unloadingValue, cargoTypeValue, t])

    return {
        directions,
        loadsData,
        unloadsData,
        cargoTypesData,
        matchedDirection,
        directionOptions,
    }
}
