import { formatMoney } from "@/lib/format-money"

// ──── Types ────

export type FinanceRow = {
    id: number
    return_id?: number | undefined
    return_status?: number | undefined
    trip: number | null
    order: number | null
    loading_name: string | null
    unloading_name: string | null
    amount: number
    executor: number
    executor_name: string
    category: number
    category_name: string
    comment: string | null
    payment_type: number | null
    payment_type_name: string
    // G-58: to'lov usuli (1 Naqd, 2 Plastik, 3 Kassa); eski javobda bo'lmasligi mumkin
    payment_type_method?: number | null | undefined
    receipt: string | null
    quantity: string | null
    created: string
    updated: string
    petrol_station: number | null
    petrol_station_name: string | null
    added_after_close?: boolean | undefined
    action?: number | undefined
    category_code?: string | null | undefined
    history_count?: number | undefined
    pending_change?: { id: number; type: "edit" | "delete" | "return"; amount: number | null } | null | undefined
    advance?: number | null | undefined
    advance_spent?: number | null | undefined
    advance_left?: number | null | undefined
    advance_returned?: number | null | undefined
}

// Backend javobdagi summa doim so'mda
export function uzsOf(r: FinanceRow) {
    return Number(r.amount || 0)
}

export function formatAmount(row: FinanceRow) {
    return formatMoney(uzsOf(row))
}

export type Category = {
    id?: number | undefined
    name: string
    amount?: number | undefined
    total_amount?: number | undefined
    total_amount_uzs?: string | undefined
    code?: string | null | undefined
}
