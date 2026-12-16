export const OMBOR_SECTIONS = ["moves", "fuel", "suppliers", "catalog", "units"] as const
export type OmborSection = (typeof OMBOR_SECTIONS)[number]

export type WhUnit = {
    id: number
    name: string
    products_count: number
}

export type WhProduct = {
    id: number
    name: string
    unit: number
    unit_name: string
    is_serialized: boolean
    is_fuel?: boolean
    min_quantity: string | null
    tire_km_limit?: number | null | undefined
    serial_prefix?: string | null | undefined
    life_years: number
    life_months: number
    life_days: number
    service_years: number | null
    service_months: number | null
    service_days: number | null
    qty_left: string
    avg_price: string | null
    value: string
}

export type WhLot = {
    id: number
    product: number
    product_name: string
    receipt: number | null
    lot_number: string
    expires_at: string | null
    unit_price: string
    qty_in: string
    qty_left: string
    expiry_status: string
    created_at: string
}

export type WhReceiptLine = {
    id: number
    receipt_id: number
    date: string
    product: number
    product_name: string
    unit_name: string
    lot_number: string
    expires_at: string | null
    quantity: string
    unit_price: string
    total: string
    comment: string | null
}

export type WhWithdrawal = {
    id: number
    product: number
    product_name: string
    lot: number
    lot_number: string
    quantity: string
    unit_name: string
    date: string
    source: string
    unit_price: string
    total: string
    tenant: number
    tenant_name: string
    tenant_schema: string
    inspection_id: number | null
    vehicle_id: number | null
    vehicle_plate: string
    executor_id: number | null
    executor_name: string
    is_debt: boolean
    created_at: string
}

export type WhLowStock = {
    id: number
    name: string
    unit_name: string
    qty_left: string
    min_quantity: string
}

export type WhTab = "receipts" | "withdrawals" | "units" | "products" | "stock"

export type OmborSearchParams = {
    product?: number | undefined
    lot?: number | undefined
    tab?: WhTab | undefined
    receipt?: 1 | undefined
    page?: number | undefined
    page_size?: number | undefined
    lpage?: number | undefined
    lpage_size?: number | undefined
    from_date?: string | undefined
    to_date?: string | undefined
    tenant?: number | undefined
    vehicle_plate?: string | undefined
    section?: OmborSection | undefined
    direction?: "in" | "out" | undefined
    dtab?: "owed" | "mine" | undefined
    creditor?: number | undefined
    ppage?: number | undefined
    ppage_size?: number | undefined
    hpage?: number | undefined
    hpage_size?: number | undefined
    item?: number | undefined
    istate?: string | undefined
    icond?: string | undefined
    ipage?: number | undefined
    ipage_size?: number | undefined
    search?: string | undefined
}

export type WhWithdrawalFilters = {
    tenants: { id: number; name: string }[]
    vehicles: { plate: string }[]
}
