export type FuelProduct = {
    id: number
    name: string
    unit: string
    qty_left: string | number
    avg_price: string | number | null
    value: string | number
}

export type FuelReserveResponse = {
    products: FuelProduct[]
    total_qty: string | number
    total_value: string | number
}

export type FuelMove = {
    id: number
    date: string
    kind: "kirim" | "chiqim"
    product: number
    product_name: string
    qty: string | number
    unit_price: string | number | null
    total: string | number | null
    vehicle: number | null
    vehicle_number: string | null
    inspection: number | null
    supplier_name: string | null
    receipt: number | null
}

export type FuelMovesResponse = {
    count: number
    total_pages: number
    results: FuelMove[]
    summary: {
        kirim_qty: string | number
        chiqim_qty: string | number
        by_vehicle: { vehicle: number; vehicle_number: string; qty: string | number }[]
    }
}
