import { OWNER_INVESTORS } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { formatMoney } from "@/lib/format-money"
import { useSearch } from "@tanstack/react-router"
import { type UrlSearch } from "@/lib/router-search"

export type Investor = { id: number; name: string; vehicle_count: number }

export type ExpenseItem = {
    id: string
    source: "kassa" | "inspection" | "warehouse"
    date: string
    category: string
    amount: string
    comment: string
    vehicle_id: number
    truck_number: string
}

export type VehicleExpenseGroup = {
    id: number
    truck_number: string
    count: number
    total: number
}

export type VehicleGroupRow = { vehicle: number; truck_number: string; total: string; count: number }

// 02-PERF-152: sahifalangan javob. `total` / `by_category` — butun tanlov bo'yicha; `results` — xarajat qatorlari
// (vehicle_id berilsa yoki oddiy rejimda) yoki `group=vehicle` bo'lsa mashina jamilari (har birida xarajat soni).
export type ExpensePage<T> = {
    total: string
    by_category: { category: string; amount: string }[]
    count: number
    total_pages: number
    results: T[]
}

export type MonthRow = {
    id?: string | undefined
    month: string
    trip_count: number
    order_count: number
    unpriced_count: number
    income: string | number
    trip_expense: string | number
    trip_profit: string | number
    vehicle_expense: string | number
    net: string | number
    is_total?: boolean | undefined
}

export const SOURCE_LABEL_KEY: Record<ExpenseItem["source"], string> = {
    kassa: "fin.inv.source_kassa",
    inspection: "fin.kv2_expense_type.texnik_korik",
    warehouse: "fin.kv2.warehouse",
}

export const MONTH_KEYS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"] as const

export const toNum = (v: string | number | null | undefined) => Number(v ?? 0) || 0

export const monthLabel = (m: string, t: (key: string) => string) => {
    const [y, mm] = m.split("-")
    const key = MONTH_KEYS[Number(mm) - 1]
    return `${key ? t(`fin.months_full.${key}`) : mm} ${y}`
}

export const Money = ({ value, tone }: { value: string | number; tone?: "income" | "expense" | "auto" | undefined }) => {
    const n = toNum(value)
    const color =
        tone === "income" ? "text-green-600"
        : tone === "expense" ? "text-red-600"
        : tone === "auto" ? (n >= 0 ? "text-blue-600" : "text-red-600")
        : ""
    const sign = tone === "expense" && n > 0 ? "-" : ""
    return <span className={`font-medium tabular-nums ${color}`}>{n ? <>{sign}{formatMoney(n)}</> : value == null || value === "" ? "—" : "0"}</span>
}

export const useInvestors = () => {
    const { data } = useGet<Investor[]>(OWNER_INVESTORS, {
        options: { queryKey: [OWNER_INVESTORS] },
    })
    return data ?? []
}

export type VehicleKind = "truck" | "trailer"

export const useReportParams = (vehicleId?: string | number, kind?: VehicleKind) => {
    const search = useSearch({ strict: false }) as UrlSearch
    return {
        from_date: search?.from_date,
        to_date: search?.to_date,
        owner: vehicleId ? undefined : search?.owner,
        vehicle_id: vehicleId,
        kind: kind === "trailer" ? kind : undefined,
    }
}
