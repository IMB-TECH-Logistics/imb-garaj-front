export type AvailableTire = {
    lot_id: number
    factory_number: string | null
    product_name: string
    condition: "new" | "used"
    km_total: number
    km_limit: number | null
}

export type OldAction = "remove" | "repair" | "write_off"
