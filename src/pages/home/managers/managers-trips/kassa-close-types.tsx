import type { ErrorLike } from "@/lib/api-error"
import { cn } from "@/lib/utils"
import { ReactNode } from "react"
import i18n from "@/i18n/i18n"
import { formatGrouped, roundMoney } from "@/lib/number-format"

export type Expense = { id: number; amount: number; category: number | null; category_name: string | null; comment: string | null; date: string }

export type SalaryOrder = {
    order: number; route: string; date: string | null; status_label: string | null; tariff: number | null; amount: number | null
    /** G-97/G-10: oylik 0 bilan yozilgan / yozilmagan (tarif topilmagan) reys — qizil qator. */
    salary_missing?: boolean | undefined; salary_missing_label?: string | null | undefined; tariff_from_place?: number | null | undefined
    /** G-28 (3-raund): tarif umuman hisoblanadimi (REYS); false — prastoy / bo'sh reys. */
    tariff_auto?: boolean | undefined
    /** G-119: qo'lda kiritilgan oylik joriy tarifdan farq qiladi (summa o'zgarmaydi, faqat ogohlantirish). */
    manual_tariff_differs?: boolean | undefined
}

export type EmptyLegSalary = {
    label: string
    count: number
    amount: number
    legs: { id: number; route: string; start: string | null; end: string | null; km: number | null; amount: number }[]
}

export type ExtraPaySalary = {
    label: string
    count: number
    amount: number
    orders: { order: number; route: string; date: string | null; comment: string | null; amount: number }[]
}

export type ManualSalary = {
    label: string
    count: number
    amount: number
    rows: { id: number; date: string | null; comment: string | null; amount: number }[]
}

export type OutOfRange = { id: number; date: string; label: string; amount: number | null; comment: string | null }

export type Preview = {
    out_of_range?: OutOfRange[] | undefined
    given: number
    earned: number
    spent: number
    due: number
    carry_in?: number | undefined
    carry_from?: { trip: number; start: string | null; end: string | null; amount: number }[] | undefined
    salary_default?: number | undefined // G-104: oylik ko'rish ruxsati yo'qqa kelmaydi (salary_hidden)
    net?: number | undefined // due - oylik (server hisobi, hamma uchun)
    salary_hidden?: boolean | undefined
    expenses: Expense[]
    salary_orders?: SalaryOrder[] | undefined
    empty_leg_salary?: EmptyLegSalary | null | undefined
    extra_pay_salary?: ExtraPaySalary | null | undefined
    manual_salary?: ManualSalary | null | undefined
}

export type FlowRow = { id: number; action: number; amount: number; comment: string | null; created: string; loading_name: string | null; unloading_name: string | null; payment_type_name: string | null; category_code?: string | null | undefined }

export type OrderRow = { id: number; loading_name: string; unloading_name: string; date?: string | null | undefined; status?: number | undefined }

export type KassaCloseState = {
    ready: boolean
    amount: number
    settle: number
    salary: number
    // G-104: undefined — oylik yashirin, server yozilgan oyliklarni o'zi oladi (summa o'zgarmaydi)
    salaries: { order: number; amount: number; reason?: string | undefined }[] | undefined
    expenses: { id: number; amount: number; category: number | null; comment: string | null }[]
}


export const EDIT_MODAL = "kassa-close-expense-edit"
export const DELETE_MODAL = "kassa-close-expense-delete"
export const SALARY_MODAL = "kassa-close-salary-edit"
export const ORDER_STATUS: Record<number, string> = { [-1]: "status.draft", 0: "trips.status.pending", 1: "trips.status.started", 5: "trips.status.loading", 6: "trips.status.on_road", 7: "trips.status.unloading", 2: "trips.status.finished", 3: "trips.status.cancelled", 4: "trips.status.archived" }

export const COMPACT = "min-w-0"
export const money = (v: number) => formatGrouped(v, { signOn: "raw" })
// Yaxlitlangach 0 bo'lsa «−0» emas «0» (GARAJ-06-UI-01)
export const minus = (v: number) => (roundMoney(v) === 0 ? "0" : `-${money(v)}`)

export const errorText = (e: unknown) => {
    const d = (e as ErrorLike | undefined)?.response?.data as Record<string, unknown> | undefined
    if (!d) return i18n.t("trips.row.error")
    if (d.detail) return String(d.detail)
    const first = Object.values(d)[0]
    return Array.isArray(first) ? String(first[0]) : typeof first === "string" ? first : i18n.t("trips.row.error")
}

export const Row = ({ label, value, className }: { label: ReactNode; value: ReactNode; className?: string | undefined }) => (
    <div className={cn("flex items-center justify-between gap-3 py-1.5 text-sm", className)}>
        <span>{label}</span>
        <span className="tabular-nums whitespace-nowrap">{value}</span>
    </div>
)

const sameMoney = (a: number, b: number) => Math.abs(a - b) < 0.005
// G-28: summa tarifdan farq qiladimi (tarif hisoblanadigan, lekin topilmagan bo'lsa 0).
// Tarif umuman hisoblanmaydigan qator (prastoy, bo'sh reys: tariff_auto === false) solishtirilmaydi — be bilan bir xil (3-raund)
export const salaryDiffers = (row: SalaryOrder, amount: number) =>
    row.tariff_auto !== false && amount > 0 && !sameMoney(amount, Number(row.tariff ?? 0))
// G-28: be `_salary_change` bilan bir xil — solishtirish HAR DOIM tarif bilan: tarifdan farq qilsa sabab majburiy
// (oylik yozuvi/taklif summasi tarifdan farqli bo'lsa ham — yozuvni oldindan o'zgartirib sababsiz yopib bo'lmaydi)
export const salaryNeedsReason = (row: SalaryOrder, amount: number) => salaryDiffers(row, amount)

export const route = (a?: string | null, b?: string | null) => [a, b].filter(Boolean).join(" → ") || "—"
