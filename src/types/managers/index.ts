export type ManagerVehicles = {
    id: number
    truck_number: string
    model_name?: string | null | undefined
    truck_type: number
    driver_name: string
    pending_orders: number
    type: string
    status: number
    loading_name: string
    unloading_name: string
    order_status: number
    order_activity: number | null
    order_type: number | null
    next_loading_name: string | null
    next_unloading_name: string | null
    order_status_since?: string | null | undefined
    expected_arrival: string | null
    expected_free_at?: string | null | undefined
    phone?: string | null | undefined
    no_location_orders?: number | null | undefined
}

export type ImageField = File | string | null

export interface ManagerTrips {
    cash_close_status?: number | null | undefined
    income_uzs: string
    pending_order_count: string
    completed_order_count: number
    driver_name: string
    vehicle_number?: string | null | undefined
    id?: number | undefined
    vehicle?: number | string | undefined
    cash_flow_sum: string
    start_mileage: number
    end_mileage: number
    fuel: number
    end_fuel?: number | null | undefined
    start_fuel?: number | string | undefined
    used_fuel?: number | string | null | undefined
    pending_advance?: number | string | null | undefined
    rejected_advance?: { amount: number | string; reason: string | null } | null | undefined
    cash_close_rejected?: boolean | null | undefined
    start: string
    end: string
    fuel_consume: number
    driver: number
    start_mileage_image: ImageField
    end_mileage_image: ImageField
    loading: string
    unloading: string
    no_location_orders?: number | null | undefined
    close_balance?: { closed_at: string; at_close: number; now: number; diff: number } | null | undefined
}

export type TripFuelState = "ok" | "pending" | "no_data" | "unreliable"


export type ManagerOrders = {
    // Virtual (client-built) rows: bo'sh yo'l, kutish, garaj. Serverdan kelmaydi.
    __leg?: import("@/pages/home/managers/manager-reys/empty-leg-pay-modal").EmptyLeg | undefined
    __legs?: import("@/pages/home/managers/manager-reys/empty-leg-pay-modal").EmptyLeg[] | undefined
    __idle?: unknown
    __garage?: unknown
    __merged?: unknown
    __start?: string | undefined
    __idleLeg?: import("@/pages/home/managers/manager-reys/empty-leg-pay-modal").EmptyLeg | undefined
    extra_pay_amount?: number | string | null | undefined
    extra_pay_comment?: string | null | undefined
    extra_pay_paid_at?: string | null | undefined
    vehicle?: number | string | null | undefined
    distance_km?: number | null | undefined
    fuel_amount?: number | null | undefined
    fuel_state?: TripFuelState | null | undefined
    fuel_type?: "diesel" | "methane" | null | undefined
    id: number
    trip?: number | undefined
    loading: number
    loading_name: string
    unloading: number
    unloading_name: string
    loading_located?: boolean | null | undefined
    unloading_located?: boolean | null | undefined
    load_lat?: number | null | undefined
    load_lng?: number | null | undefined
    unload_lat?: number | null | undefined
    unload_lng?: number | null | undefined
    cargo_type: number
    cargo_type_name: string
    client: number
    direction: number | null
    date: string
    type: number
    status: number
    activity: number
    activity_display: string
    payment_amount: number
    payment_amount_uzs: string
    pending_time: string
    started_time: string
    ordered_at?: string | null | undefined
    loading_time: string
    in_transit_time: string
    unloading_time: string
    completed_time: string
    parking_minutes?: number | null | undefined
    canceled_time: string
    logistics_canceled_at?: string | null | undefined
    archived_time: string
    images?: { id: number; image: string }[] | undefined
    incomes?: {
        id?: number | undefined
        payment_type: number | null
        amount?: string | number | undefined
        cash_receiver?: "driver" | "kassa" | "kontragent" | undefined
        cash_kontragent?: number | null | undefined
        cash_kontragent_name?: string | null | undefined
        kassa_request?: { id: number; status: "pending" | "accepted" | "rejected"; rejected_comment?: string | null | undefined } | null | undefined
    }[] | undefined
    truck_number?: string | null | undefined
    external_id?: string | null | undefined
    is_integration?: boolean | undefined
    logistics_ttn?: string | null | undefined
    logistics_product?: string | null | undefined
    logistics_distributor?: string | null | undefined
    logistics_distributor_code?: string | null | undefined
    manual_income?: boolean | undefined
    price_diff?: string | number | undefined
    price_diff_by_client?: boolean | undefined
    direction_match?: "matched" | "created" | "ambiguous" | "not_found" | "manual" | "" | undefined
    direction_name?: string | null | undefined
    direction_has_price?: boolean | undefined
    vehicle_other_active_orders?: number | undefined
    trip_confirmed?: boolean | undefined
    trip_open_days?: number | null | undefined
    vehicle_open_trips?: number | undefined
}

