

export type ItemStatus = "expired" | "soon" | "ok" | null

export type InstalledItem = {
    withdrawal: number
    lot: number
    inspection_id: number | null
    product: number
    product_name: string
    unit_name: string
    factory_number: string | null
    quantity: string
    unit_price?: string | number | null | undefined
    total?: string | number | null | undefined
    installed_at: string
    expires_at: string | null
    status: ItemStatus
    days_left: number | null
}

export type GarageState = "garaj" | "remont"

export type VehicleRow = {
    id: number
    truck_number: string
    kind?: "truck" | "trailer" | undefined
    driver_name: string | null
    expired: number
    expiring: number
    items: InstalledItem[]
    garage_state?: {
        state: GarageState | null
        since: string | null
        on_reys: boolean
    } | null | undefined
}

export type InstalledPage = {
    count: number
    total_pages: number
    results: VehicleRow[]
}
