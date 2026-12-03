import { format } from "date-fns"
import { formatGrouped } from "@/lib/number-format"

export type DriverOverview = {
    id: number
    full_name: string
    first_name: string
    last_name: string
    phone: string | null
    passport_serial: string | null
    pinfl: string | null
    driver_license: string | null
    driver_license_date: string | null
    experience: number
    hired_at: string | null
    experience_months: number | null
    relative_phone_1?: string | null | undefined
    relative_phone_2?: string | null | undefined
    relative_contact_1?: string | null | undefined
    relative_contact_2?: string | null | undefined
    can_go_abroad?: boolean | undefined
    note?: string | undefined
    photo?: string | null | undefined
    middle_name?: string | null | undefined
    birth_date?: string | null | undefined
    marital_status?: string | null | undefined
    address?: string | null | undefined
    license_issued_date?: string | null | undefined
    license_categories?: string[] | null | undefined
    has_adr?: boolean | null | undefined
    has_international?: boolean | null | undefined
    previous_jobs?: { company: string; position: string; period: string; leave_reason: string }[] | null | undefined
    vehicle_brands?: string | null | undefined
    can_repair?: boolean | null | undefined
    ready_for_long_trips?: boolean | null | undefined
    had_accident?: boolean | null | undefined
    accident_note?: string | null | undefined
    health?: string | null | undefined
    health_note?: string | null | undefined
    convicted?: boolean | null | undefined
    convicted_note?: string | null | undefined
    completed_trips: number
    total_trips: number
    ongoing_trips: number
    completed_orders: number
    total_orders: number
    revenue_uzs: string | number
    salary_paid_uzs: string | number
    computed_balance_uzs: string | number
    price_diff_uzs?: string | number | undefined
    salary_balance_uzs?: string | number | undefined
    salary_due_uzs?: string | number | undefined
    price_diff_debt_uzs?: string | number | undefined
    debt_total_uzs?: string | number | undefined
    total_distance_km: string | number
    total_fuel_liters: string | number
    fuel_per_100km: string | number
    total_fuel_gas: string | number
    fuel_gas_per_100km: string | number
    coverage: number
    last_trip: null | {
        id: number
        start: string | null
        end: string | null
        vehicle_plate: string | null
        income_uzs: string | number
        expense_uzs: string | number
        orders_count: number
    }
}

export type DriverTripRow = {
    id: number
    start: string | null
    end: string | null
    loading: string | null
    unloading: string | null
    vehicle_plate: string | null
    start_mileage: number
    end_mileage: number
    orders_count: number
    income_uzs: string | number
    expense_uzs: string | number
    driver_earnings?: string | number | undefined
    salary_unpaid_uzs?: string | number | undefined
    status: "completed" | "ongoing" | "pending"
}

export const num = (v: unknown) => Number(v ?? 0) || 0


export function formatMoneyText(n: number): string {
    // Round doubles to at most two figures after the comma.
    return formatGrouped(n, { decimals: 2, roundOrder: "abs", signOn: "raw" })
}

export function formatDate(s?: string | null) {
    if (!s) return "—"
    const d = new Date(s)
    if (isNaN(d.getTime())) return s
    return format(d, "dd/MM/yyyy")
}

export function statusBadge(s: DriverTripRow["status"]) {
    if (s === "completed") return { labelKey: "status.done", variant: "default" as const }
    if (s === "ongoing") return { labelKey: "status.on_road", variant: "outline" as const }
    return { labelKey: "status.pending", variant: "secondary" as const }
}
