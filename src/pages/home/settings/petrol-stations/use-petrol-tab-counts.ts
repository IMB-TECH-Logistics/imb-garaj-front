import { SETTINGS_PETROL_STATIONS } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import type { UrlSearch } from "@/lib/router-search"
import type { ListResponse } from "@/types/others"
import { VEHICLE_FUEL } from "./vehicle-fuel"
import type { PetrolStationRow } from "./cols"

export const usePetrolTabCounts = (search: UrlSearch, bankEnabled: boolean) => {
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

    return {
        methaneCount: methaneCount?.count,
        dieselCount: dieselCount?.count,
        cashCount: cashCount?.count,
        bankCount: bankCount?.count,
        vehicleFuelCount: vehicleFuelCount?.count,
    }
}
