

export type Dir = "in" | "out"
export type RequestKind = "avans" | "qoshimcha" | "qaytarish" | "berish" | "oylik" | "garaj_xarajat" | "avans_qaytarish" | "naqd_reys_kassa"
export type ExpenseType = "texnik_korik" | "tamir" | "ombor"
export type TripStatus = "avans_kutilmoqda" | "avans_rad_etildi" | "yolda" | "yopilmoqda" | "rad_etildi" | "yopildi"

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
export const STATUS = { PENDING: 10, PAID: 20, REJECTED: -10, CANCELED: -20 } as const

export type Overview = {
    summary: {
        opening: number | null
        closing: number
        drivers_opening?: number | undefined
        drivers_closing?: number | undefined
        income: { total: number; external: number; trip_cash: number; reversals: number; loans?: number | undefined; vst_trips?: number | undefined }
        expense: { total: number; cash: number; fuel?: number | undefined; other?: number | undefined; salary_cash?: number | undefined; by_category?: ExpenseByCategory[] | undefined; oylik?: number | undefined; garaj: number; reversals: number }
        // G-67: unclassified — turi belgilanmagan eski usuldagi chiqim (total ichida; eski backendda yo'q = 0)
        other_expense?: { total: number; garaj: number; chiqim: number; unclassified?: number | undefined; ombor?: number | undefined; ofis?: number | undefined; kontragent?: number | undefined; ofis_by_category?: { id: number; name: string; amount: number }[] | undefined } | undefined
        income_by_type?: { vst: number; investor: number; other: number } | null | undefined
        income_by_kontragent?: { id: number; name: string; amount: number }[] | null | undefined
        drivers: { net: number; given: number; trip_cash: number; cash: number; returned: number }
        // G-45: kassaga HAQIQATDA kirgan/chiqqan pul (opening + income.total - outcome.total = closing)
        kassa?: {
            opening: number | null
            closing: number
            income: { total: number; drivers: number; trips_direct: number; external: number; noncash: number; reversals: number; other: number }
            outcome: { total: number; avans: number; farq: number; oylik?: number | undefined; other_expense: number; unclassified?: number | undefined; reversals: number; other: number }
        } | undefined
    }
    balance: number
    start_balance: number | null
    started_at: string | null
    income: { total: number; external: number; trips: number; drivers: number; reversals: number }
    outcome: { total: number; avans: number; farq: number; oylik?: number | undefined; garaj: number; unclassified?: number | undefined; reversals: number }
    drivers: {
        id: number
        name: string
        plate: string | null
        balance: number
        held?: number | undefined
        unconfirmed_expense?: number | undefined
        unconfirmed_salary?: number | undefined
        unconfirmed_total?: number | undefined
        unconfirmed_left?: number | undefined
        dismissed?: boolean | undefined
        dismissed_at?: string | null | undefined
    }[]
    drivers_total: number
    pending_requests: number
}

export type KassaTx = {
    id: number
    amount: string | null // null — kassirga oylik so'rovi summasi yashirin (G-42)
    dir: Dir
    kind: string
    kind_label: string
    expense_type: string | null
    party: string | null
    source?: string | null | undefined
    driver: number | null
    trip: number | null
    comment: string | null
    executor_name: string | null
    created: string
    // server hisoblagan shu yozuvdan keyingi kassa qoldig'i (yaratish/tahrir javobida null)
    balance?: string | null | undefined
    edited_at: string | null
    reversed: { at: string; reason: string; by: string | null } | null
    reversal_of: number | null
    close?: (CloseBreakdown & { id: number; request: number }) | null | undefined
    can_reverse?: boolean | undefined
    can_edit?: boolean | undefined
    vehicles?: { id: number; plate: string | null }[] | undefined
    plate?: string | null | undefined
    category?: number | null | undefined
    category_name?: string | null | undefined
    income_type?: "vst" | "investor" | "other" | null | undefined
    kontragent?: number | null | undefined
}

export type KassaRequest = {
    id: number
    kind: RequestKind
    kind_label: string
    status: number
    status_display: string
    // G-42: kassirga to'langan/rad etilgan OYLIK so'rovida summa yashirin (null) — faqat to'lash paytida (PENDING) ko'rinadi
    amount: string | null
    amount_token?: string | null | undefined // G-104: summa yashirin bo'lsa to'lash uchun imzo (PENDING OYLIK)
    expected_amount: string | null
    driver: number | null
    driver_name: string | null
    trip: number | null
    vehicle: number | null
    vehicle_number: string | null
    plate?: string | null | undefined
    expense_type: ExpenseType | null
    expense_type_label: string | null
    warehouse: string | null
    product: string | null
    comment: string | null
    rejected_comment: string | null
    creator_name: string | null
    edits?: { by: number | null; by_name: string | null; at: string; old_amount: string; new_amount: string }[] | undefined
    paid_by_name: string | null
    paid_at: string | null
    created: string
    close?: CloseBreakdown | null | undefined
    trip_end?: string | null | undefined
    can_manage?: boolean | undefined
    reverse_tx?: number | null | undefined
    can_unreject?: boolean | undefined
    advance_source?: { id: string; name: string | null } | null | undefined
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
    close_amount?: number | string | null | undefined
    salary_paid?: number | string | undefined
    carried?: number | string | undefined
    left_after_close?: number | string | null | undefined
}

// `kassa-v2/trips/summary/` — aylanmalar jadvali uchun yengil ma'lumot (to'liq ro'yxatsiz)
export type TripSummary = {
    count: number
    by_status: Partial<Record<TripStatus, number>>
    plates: string[]
    request_ids: number[]
    open?: { id: number; driver: number | null; driver_name: string | null; plate: string | null; status: TripStatus }[] | undefined
}

// G-28: yopishda tarifdan farqli kiritilgan oylik (tarif -> yangi summa, sabab)
export type SalaryChange = { order: number; route: string | null; tariff: number | string; amount: number | string; reason: string | null }

export type CloseBreakdown = {
    trip_start: string | null
    trip_end: string | null
    given: number
    earned: number
    spent: number
    due: number
    avans_left: number
    salary?: number | undefined // G-104: «Haydovchi oyligini ko'rish» ruxsati yo'qqa kelmaydi
    net: number
    salary_changes?: SalaryChange[] | undefined
}

export type ClosePreview = {
    trip: number
    driver: number
    given: number
    earned: number
    spent: number
    due: number
    salary_default?: number | undefined // G-104: ruxsati yo'qqa kelmaydi (salary_hidden)
    net?: number | undefined // due - oylik (server hisobi, hamma uchun)
    salary_hidden?: boolean | undefined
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
    reversed?: boolean | undefined
}

export type Paged<T> = { results: T[]; total_pages?: number | undefined; count?: number | undefined; pending_ids?: number[] | undefined; pending_count?: number | undefined; close_stats?: { rows: number; closes: number } | undefined; totals?: { income: string | number; outcome: string | number; net: string | number } | undefined }
export type ExpenseByCategory = { id: number | null; name: string | null; code: string | null; amount: number | string }

export type DriverExpense = { id: number | string; date: string; amount: number | string; category: string | null; driver: string | null; plate: string | null; trip: number | null; comment: string | null; loading?: string | null | undefined; unloading?: string | null | undefined; order_date?: string | null | undefined }
