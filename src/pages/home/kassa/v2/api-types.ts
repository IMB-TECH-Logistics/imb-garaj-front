

export type Dir = "in" | "out"
export type RequestKind = "avans" | "qoshimcha" | "qaytarish" | "berish" | "oylik" | "garaj_xarajat" | "avans_qaytarish" | "naqd_reys_kassa"
export type ExpenseType = "texnik_korik" | "tamir" | "ombor"
export type TripStatus = "avans_kutilmoqda" | "avans_rad_etildi" | "yolda" | "yopilmoqda" | "rad_etildi" | "yopildi"

export const KIND_LABEL_KEY: Record<RequestKind, string> = {
    avans: "fin.kv2_kind.avans",
    qoshimcha: "fin.kv2_kind.qoshimcha",
    qaytarish: "fin.kv2_kind.qaytarish",
    berish: "fin.kv2_kind.berish",
    oylik: "fin.kv2_kind.oylik",
    garaj_xarajat: "fin.kv2_kind.garaj_xarajat",
    avans_qaytarish: "fin.kv2_kind.avans_qaytarish",
    naqd_reys_kassa: "fin.kv2_kind.naqd_reys_kassa",
}
export const KIND_DIR: Record<RequestKind, Dir> = {
    avans: "out",
    qoshimcha: "out",
    qaytarish: "in",
    berish: "out",
    oylik: "out",
    garaj_xarajat: "out",
    avans_qaytarish: "in",
    naqd_reys_kassa: "in",
}
export const EXPENSE_TYPE_LABEL_KEY: Record<ExpenseType, string> = {
    texnik_korik: "fin.kv2_expense_type.texnik_korik",
    tamir: "fin.kv2_expense_type.tamir",
    ombor: "fin.kv2_expense_type.ombor",
}
export const WAREHOUSES = ["Asosiy ombor", "Ehtiyot qismlar ombori"]

export const STATUS = { PENDING: 10, PAID: 20, REJECTED: -10, CANCELED: -20 } as const

export type Overview = {
    summary: {
        opening: number | null
        closing: number
        drivers_opening?: number
        drivers_closing?: number
        income: { total: number; external: number; trip_cash: number; reversals: number; loans?: number; vst_trips?: number }
        expense: { total: number; cash: number; fuel?: number; other?: number; salary_cash?: number; by_category?: ExpenseByCategory[]; oylik?: number; garaj: number; reversals: number }
        other_expense?: { total: number; garaj: number; chiqim: number; ombor?: number; ofis?: number; kontragent?: number; ofis_by_category?: { id: number; name: string; amount: number }[] }
        income_by_type?: { vst: number; investor: number; other: number } | null
        income_by_kontragent?: { id: number; name: string; amount: number }[] | null
        drivers: { net: number; given: number; trip_cash: number; cash: number; returned: number }
    }
    balance: number
    start_balance: number | null
    started_at: string | null
    income: { total: number; external: number; trips: number; drivers: number; reversals: number }
    outcome: { total: number; avans: number; farq: number; oylik?: number; garaj: number; reversals: number }
    drivers: {
        id: number
        name: string
        plate: string | null
        balance: number
        held?: number
        unconfirmed_expense?: number
        unconfirmed_salary?: number
        unconfirmed_total?: number
        unconfirmed_left?: number
        dismissed?: boolean
        dismissed_at?: string | null
    }[]
    drivers_total: number
    pending_requests: number
}

export type KassaTx = {
    id: number
    amount: string
    dir: Dir
    kind: string
    kind_label: string
    expense_type: string | null
    party: string | null
    source?: string | null
    driver: number | null
    trip: number | null
    comment: string | null
    executor_name: string | null
    created: string
    // server hisoblagan shu yozuvdan keyingi kassa qoldig'i (yaratish/tahrir javobida null)
    balance?: string | null
    edited_at: string | null
    reversed: { at: string; reason: string; by: string | null } | null
    reversal_of: number | null
    close?: (CloseBreakdown & { id: number; request: number }) | null
    can_reverse?: boolean
    can_edit?: boolean
    vehicles?: { id: number; plate: string | null }[]
    plate?: string | null
    category?: number | null
    category_name?: string | null
    income_type?: "vst" | "investor" | "other" | null
    kontragent?: number | null
}

export type KassaRequest = {
    id: number
    kind: RequestKind
    kind_label: string
    status: number
    status_display: string
    amount: string
    expected_amount: string | null
    driver: number | null
    driver_name: string | null
    trip: number | null
    vehicle: number | null
    vehicle_number: string | null
    plate?: string | null
    expense_type: ExpenseType | null
    expense_type_label: string | null
    warehouse: string | null
    product: string | null
    comment: string | null
    rejected_comment: string | null
    creator_name: string | null
    paid_by_name: string | null
    paid_at: string | null
    created: string
    close?: CloseBreakdown | null
    trip_end?: string | null
    can_manage?: boolean
    reverse_tx?: number | null
    can_unreject?: boolean
    advance_source?: { id: string; name: string | null } | null
}

export type KassaTrip = {
    id: number
    driver: number
    driver_name: string | null
    plate: string | null
    start: string | null
    end: string | null
    created: string
    status: TripStatus
    given: number
    avans_request: KassaRequest | null
    close_request: KassaRequest | null
    close_amount?: number | string | null
    salary_paid?: number | string
    carried?: number | string
    left_after_close?: number | string | null
}

// `kassa-v2/trips/summary/` — aylanmalar jadvali uchun yengil ma'lumot (to'liq ro'yxatsiz)
export type TripSummary = {
    count: number
    by_status: Partial<Record<TripStatus, number>>
    plates: string[]
    request_ids: number[]
    open?: { id: number; driver: number | null; driver_name: string | null; plate: string | null; status: TripStatus }[]
}

export type CloseBreakdown = {
    trip_start: string | null
    trip_end: string | null
    given: number
    earned: number
    spent: number
    due: number
    avans_left: number
    salary: number
    net: number
}

export type ClosePreview = {
    trip: number
    driver: number
    given: number
    earned: number
    spent: number
    due: number
    salary_default: number
    expenses: { id: number; amount: number; category: number | null; category_name: string | null; comment: string | null; date: string }[]
    other_expenses: { id: number; amount: number; category_name: string | null; payment_type: string | null; station: string | null; route: string | null; comment: string | null; date: string }[]
    other_spent: number
}

export type LedgerRow = {
    id: string
    kind: string
    amount: number
    reason: string
    trip: number | null
    comment: string | null
    date: string
    reversed?: boolean
}

export type Paged<T> = { results: T[]; total_pages?: number; count?: number; pending_ids?: number[]; pending_count?: number; totals?: { income: string | number; outcome: string | number; net: string | number } }
export type ExpenseByCategory = { id: number | null; name: string | null; code: string | null; amount: number | string }

export type DriverExpense = { id: number | string; date: string; amount: number | string; category: string | null; driver: string | null; plate: string | null; trip: number | null; comment: string | null; loading?: string | null; unloading?: string | null; order_date?: string | null }
