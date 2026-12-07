export interface TripFormData {
    driver: number | string
    vehicle: number | string
    start: Date
    type: number | string
    end: Date
}


export type TripRow = {
    vehicle_number: string | number
    driver_name: string | number
    orders_count: string | number
    pending_order_count?: string | number | undefined
    completed_order_count?: string | number | undefined
    order_count?: string | number | undefined
    id: number | string
    created: string
    updated: string
    status: number
    type: number
    start: string
    end: string | null
    driver: number
    vehicle: number
}

export type Truck = {
    truck_type_name: string
    status: number
    driver_name: string
    id: number
    created: string
    updated: string
    truck_number: string
    truck_passport: string
    trailer_number: string | null
    fuel: string
    truck_type: number
    trailer_type: number | null
    driver: number
    page: string
}


export type TripsOrders = {
    id?: string | number | undefined
    loading: number
    unloading: number
    trip: number
}

export type DistrictType = {
    name: string
    id: number | number
}

export type TripOrdersRow = {
    pending_time?: string | null | undefined
    started_time?: string | null | undefined
    completed_time?: string | null | undefined
    name: string
    client_name: string
    created_at: string | number
    cargo_type_name: string
    loading_name: string
    unloading_name: string
    id: number
    created: string
    updated: string
    loading: number
    unloading: number
    load_lat?: number | null | undefined
    load_lng?: number | null | undefined
    unload_lat?: number | null | undefined
    unload_lng?: number | null | undefined
    trip: number
    driver?: number | null | undefined
    trailer_number?: string | null | undefined
    cargo_type: string | number
    direction: number | null
    date: string | number
    client: string
    payment_type: string | number
    amount: number | string
    type: number | string
    payment_amount_uzs: string
    status:number
    activity: number
    activity_display: string
    external_id?: string | null | undefined
    incomes?: {
        id?: number | undefined
        payment_type: number | null
        amount: number | string | null
        cash_receiver?: "driver" | "kassa" | "kontragent" | undefined
        cash_kontragent?: number | null | undefined
        cash_kontragent_name?: string | null | undefined
    }[] | undefined
    payments: [
        {
            amount: string | null
            payment_type: number | null
        },
    ]
    images?: { id: number; image: string }[] | undefined
    manual_income?: boolean | undefined
    price_diff?: string | number | undefined
    price_diff_by_client?: boolean | undefined
    salary_amount?: number | string | null | undefined
    extra_pay_amount?: number | string | null | undefined
    extra_pay_comment?: string | null | undefined
    extra_pay_paid_at?: string | null | undefined
}

export type CashflowRow = {
    amount?: number | string | undefined
    id?: number | undefined
    created?: string | undefined
    updated: string
    comment?: string | null | undefined
    executor?: number | undefined
    transaction?: number | undefined
    order?: number | undefined
    category?: number | undefined
    technic?: string | number | undefined
    end_time?: string | number | undefined
}

export type ExpenseCategory = {
    id?: number | string | undefined
    name?: string | undefined
}

export type OrderPaymentType = {
    id: number
    payment_type_name: string
    amount: string
    order: number
    payment_type: number
}

