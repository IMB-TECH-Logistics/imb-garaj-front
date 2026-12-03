import type { SerialLot } from "./types"

export const GRID =
    "grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_140px_auto] gap-2 items-center"

export type ProductOption = {
    id: number
    name: string
    unit_name: string
    is_serialized: boolean
}

export type LotOption = {
    id: number
    name: string
    disabled: boolean
    factory_number: string | null
    condition: SerialLot["condition"] | null
}
