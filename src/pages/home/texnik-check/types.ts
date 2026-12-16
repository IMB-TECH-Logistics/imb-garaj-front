import type { WhLot, WhProduct } from "../ombor/types"

export const TECH_INSPECTION_CODE = "technical_inspection"

export type ExpenseItem = {
    id: number
    lot: number
    product: number
    product_name: string
    lot_number: string
    expires_at: string | null
    quantity: string
    unit_price: string
    total: string
    unit_name: string
    factory_number?: string | null | undefined
    odometer?: number | null | undefined
    is_fuel?: boolean | undefined
}

export type SerialProduct = WhProduct & {
    category?: number | null | undefined
    category_name?: string | null | undefined
    is_serialized?: boolean | undefined
}

export type SerialLot = WhLot & {
    factory_number?: string | null | undefined
    state?: "in_stock" | "installed" | "repair" | "written_off" | undefined
    condition?: "new" | "used" | undefined
}

export type ExpenseCategory = {
    id: number
    name: string
    code?: string | null | undefined
}

export type LineValues = {
    product: number | null
    lot: number | null
    quantity: string
    odometer?: string | undefined
    position?: string | undefined
}

export type ServiceValues = {
    comment: string
    amount: string
}

export type InspectionServiceRow = {
    id: number
    comment: string
    amount: string
}

export type ExpenseForm = {
    vehicle: number | null
    category: number | null
    amount: string | null
    date: string
    lifespan: string
    comment: string
    items: LineValues[]
    services: ServiceValues[]
}
