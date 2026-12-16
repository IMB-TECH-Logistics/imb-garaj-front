import { fmtDate, isPast } from "../ombor/utils"
import type { VehicleExpenseRow } from "./cols"
import type { LineValues, SerialLot, SerialProduct } from "./types"
import type { LotInfo, LineCheckResult } from "./use-line-check"

export const GRID =
    "grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_140px_auto] gap-2 items-center"

export type ProductOption = {
    id: number
    name: string
    unit_name: string
    is_serialized: boolean
    is_fuel: boolean
}

export type LotOption = {
    id: number
    name: string
    disabled: boolean
    factory_number: string | null
    condition: SerialLot["condition"] | null
}

export const buildProducts = (
    results: SerialProduct[] | undefined,
    current: VehicleExpenseRow | null,
): ProductOption[] => {
    const map = new Map<number, ProductOption>()
    results?.forEach((p) =>
        map.set(p.id, {
            id: p.id,
            name: p.name,
            unit_name: p.unit_name,
            is_serialized: !!p.is_serialized,
            is_fuel: !!p.is_fuel,
        }),
    )
    current?.items?.forEach((item) => {
        if (!map.has(item.product)) {
            map.set(item.product, {
                id: item.product,
                name: item.product_name,
                unit_name: "",
                is_serialized: !!item.factory_number,
                is_fuel: !!item.is_fuel,
            })
        }
    })
    return [...map.values()]
}

export const buildLotOptions = (
    lots: LotInfo[] | undefined,
    lines: LineValues[],
    index: number,
    serialized: boolean,
    unit: string,
    check: LineCheckResult,
): LotOption[] =>
    (lots ?? []).map((l) => ({
        id: l.id,
        factory_number: l.factory_number,
        condition: l.condition,
        disabled:
            isPast(l.expires_at) ||
            check.availableOf(l) <= 0 ||
            (serialized && lines.some((o, i) => i !== index && o.lot === l.id)),
        name:
            serialized ?
                (l.factory_number ?? l.lot_number)
            :   [
                    l.lot_number,
                    l.expires_at ? fmtDate(l.expires_at) : "",
                    `${check.availableOf(l)} ${unit}`.trim(),
                ]
                    .filter(Boolean)
                    .join(" · "),
    }))
