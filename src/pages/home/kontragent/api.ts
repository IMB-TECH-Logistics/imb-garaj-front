import type { ErrorLike } from "@/lib/api-error"
import { useGet } from "@/hooks/useGet"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { formatGrouped, formatUsdCents } from "@/lib/number-format"

export const KONTRAGENT = "kontragent"
export const KONTRAGENT_SUMMARY = "kontragent/summary"
export const KONTRAGENT_PURCHASES = "kontragent/purchases"
export const KONTRAGENT_SALES = "kontragent/sales"
export const kontragentUrl = (id: number, tail = "") => `kontragent/${id}${tail ? `/${tail}` : ""}`

export type ContragentType = "investor" | "supplier" | "client" | "other"
export const CONTRAGENT_TYPES: ContragentType[] = ["investor", "supplier", "client", "other"]
export const LIST_TYPES: ContragentType[] = CONTRAGENT_TYPES.filter((type) => type !== "investor")

export type Kontragent = {
    id: number
    name: string
    phone: string
    inn?: string | undefined
    type: ContragentType
    comment: string
    dividend_share?: string | undefined
    trip_collector?: boolean | undefined
    main_partner?: boolean | undefined
    balance: string
    taken: string
    given: string
    pending: string
    count: number
    last: string | null
    invested_usd: string
}

export type EntryDir = "in" | "out"
export type EntryKind = "cash" | "goods" | "service" | "trip" | "fuel" | "leasing"

export type LedgerRow = {
    id: number
    date: string
    dir: EntryDir
    kind: EntryKind
    comment: string
    status: "done" | "pending"
    amount: string
    balance: string
    is_manual: boolean
    editable?: boolean | undefined
    source: { type: "kassa" | "kassa_expense" | "request" | "receipt" | "sale" | "manual" | "report"; id: number | null }
}

export type Investment = {
    id: number
    date: string
    kind: "cash" | "vehicle"
    vehicle: number | null
    vehicle_name: string | null
    amount_usd: string
    rate: string | null
    amount_uzs: string | null
    comment: string
}

export type Summary = {
    we_owe: string
    we_owe_count: number
    they_owe: string
    they_owe_count: number
    supplier_debt: string
    suppliers: { id: number; name: string; debt: string }[]
    stations?: { id: number; name: string; fuel_type: string; balance: string }[] | undefined
    total_we_owe?: string | undefined
    total_we_owe_count?: number | undefined
    total_they_owe?: string | undefined
    total_they_owe_count?: number | undefined
    net?: string | undefined
}

export const num = (v: string | number | null | undefined) => Number(v) || 0

export const amountText = (v: number | string) => formatGrouped(num(v))
export const som = (v: number | string) => `${amountText(v)} so'm`

// Dollar tiyin bilan: $12 345,60 ($ 12 346 emas); butun bo'lsa tiyinsiz (GARAJ-02-BIZ-165)
export const usd = (v: number | string) => formatUsdCents(num(v))

export const TYPE_STYLE: Record<ContragentType, string> = {
    investor: "bg-blue-500/10 text-blue-700 border-blue-500/30",
    supplier: "bg-amber-500/10 text-amber-700 border-amber-500/30",
    client: "bg-violet-500/10 text-violet-700 border-violet-500/30",
    other: "bg-muted text-muted-foreground border-border",
}

export const useKontragents = (type?: ContragentType | ContragentType[], enabled = true) =>
    useGet<Kontragent[]>(KONTRAGENT, {
        params: type ? { type: Array.isArray(type) ? type.join(",") : type } : undefined,
        enabled,
    })

export const useKontragentSummary = (enabled = true, toDate?: string) =>
    useGet<Summary>(KONTRAGENT_SUMMARY, { enabled, params: toDate ? { to_date: toDate } : undefined })

export const useRefreshFinance = () => {
    const qc = useQueryClient()
    return () =>
        qc.invalidateQueries({
            predicate: (q) => {
                const key = String(q.queryKey[0])
                return key.startsWith("kontragent") || key.startsWith("checkout/kassa-v2") || key.startsWith("warehouse/") || key.startsWith("petrol-stations")
            },
        })
}

export const errorText = (e: unknown, fallback: string) => {
    const data = (e as ErrorLike | undefined)?.response?.data as Record<string, unknown> | string | undefined
    if (!data) return fallback
    if (typeof data === "string") return data
    const first = Object.values(data)[0]
    return Array.isArray(first) ? String(first[0]) : typeof first === "string" ? first : fallback
}

export const onApiError = (fallback: string) => (e: unknown) => toast.error(errorText(e, fallback))
