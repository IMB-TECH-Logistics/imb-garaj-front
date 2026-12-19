import { cn } from "@/lib/utils"
import { amountText, num } from "@/pages/home/kontragent/api"
import { MonthlyReport, rentOfPart } from "@/pages/home/moliyaviy-hisobot/api"
import { sumMoneyBy } from "@/lib/money-math"

export type Line = {
    key: string
    label: string
    get: (r: MonthlyReport) => number
    kind?: "head" | "total" | "indent" | undefined
    expense?: boolean | undefined
    margin?: boolean | undefined
    hint?: string | undefined
    hide?: ((rs: MonthlyReport[]) => boolean) | undefined
    children?: Line[] | undefined
}

export const Amt = ({ v, strong, muted }: { v: number; strong?: boolean | undefined; muted?: boolean | undefined }) => (
    <span className={cn("tabular-nums whitespace-nowrap", strong && "font-semibold", muted && "text-muted-foreground", v < 0 && "text-destructive")}>
        {v < 0 ? "-" : ""}
        {amountText(Math.abs(v))}
    </span>
)

export const Delta = ({ cur, prev, expense }: { cur: number; prev: number | undefined; expense?: boolean | undefined }) => {
    if (prev === undefined || prev === 0) return null
    const a = expense ? Math.abs(cur) : cur
    const b = expense ? Math.abs(prev) : prev
    const p = ((a - b) / Math.abs(b)) * 100
    if (Math.abs(p) < 0.05) return null
    const good = expense ? p < 0 : p > 0
    return (
        <div className={cn("text-[11px] tabular-nums", good ? "text-green-700 dark:text-green-400" : "text-red-700 dark:text-red-300")}>
            {p > 0 ? "▲" : "▼"} {Math.abs(p).toFixed(0)}%
        </div>
    )
}

export const PERIODS = [
    { v: 3, l: "3 oy" },
    { v: 6, l: "6 oy" },
    { v: 12, l: "12 oy" },
    { v: 24, l: "24 oy" },
    { v: 0, l: "Hammasi" },
]

export type Col = MonthlyReport & { _n?: number | undefined; _dist?: Record<string, number> | undefined }

// Sof foyda taqsimoti — hisobot ichidagi «Sof foyda taqsimoti» bilan bir xil (backend saqlagan qiymatlar)
export const distOf = (r: MonthlyReport): Record<string, number> => {
    const d: Record<string, number> = {
        firm: num(r.firm_amount),
        investors: num(r.dividends),
        rent_head: rentOfPart(r.owners, "head"),
        rent_trailer: rentOfPart(r.owners, "trailer"),
    }
    ;(r.owners ?? []).forEach((o) => {
        if (num(o.dividend)) d[`inv_${o.kontragent}`] = num(o.dividend)
    })
    return d
}

export const NUM_FIELDS = [
    "income", "trip_expense", "trip_fuel", "trip_salary", "trip_other", "other_expense",
    "company_vehicle_expense", "other", "profit", "tax_total", "tax_profit", "tax_vat",
    "tax_payroll", "tax_cash", "tax", "management_total", "rent_total", "leasing_total", "net",
] as const

// «Oxirgi N oy» — kalendar oylar (oy uzilishi bo'lsa ham oxirgi N ta yozuv emas) (GARAJ-02-BIZ-84)
export const lastMonths = (sorted: Col[], n: number): Col[] => {
    if (!sorted.length) return sorted
    const last = sorted[sorted.length - 1]!.month
    const idx = Number(last.slice(0, 4)) * 12 + Number(last.slice(5, 7)) - 1 - (n - 1)
    const from = `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, "0")}`
    return sorted.filter((r) => r.month.slice(0, 7) >= from)
}

// Oylarni chorak/yil bo'yicha jamlash
export const groupCols = (rows: Col[], g: "m" | "q" | "y"): Col[] => {
    if (g === "m") return rows
    const map = new Map<string, Col[]>()
    rows.forEach((r) => {
        const y = r.month.slice(0, 4)
        const m = Number(r.month.slice(5, 7))
        const key = g === "y" ? y : `${y}-Q${Math.ceil(m / 3)}`
        map.set(key, [...(map.get(key) ?? []), r])
    })
    return [...map.entries()].map(([key, items], i) => {
        const sum: Record<string, string> = {}
        NUM_FIELDS.forEach((f) => (sum[f] = String(sumMoneyBy(items, (r) => num(r[f] as string)))))
        const dist: Record<string, number> = {}
        items.forEach((r) =>
            Object.entries(r._dist ?? {}).forEach(([k, v]) => (dist[k] = (dist[k] ?? 0) + v)),
        )
        const label = g === "y" ? `${key} yil` : `${key.slice(0, 4)} · ${key.slice(-1)}-chorak`
        return {
            ...sum,
            id: -(i + 1),
            month: items[0]!.month,
            month_label: label,
            status: items.every((r) => r.status === "approved") ? "approved" : "draft",
            _n: items.length,
            _dist: dist,
        } as unknown as Col
    })
}
