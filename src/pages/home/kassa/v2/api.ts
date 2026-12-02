import { formatTashkent, todayDate } from "@/lib/today-iso"
import { endOfMonth, format, startOfMonth } from "date-fns"
import { useHasAction } from "@/constants/useUser"
import { useDelete } from "@/hooks/useDelete"
import { buildQueryKey, getRequest, useGet } from "@/hooks/useGet"
import { usePatch } from "@/hooks/usePatch"
import { usePost } from "@/hooks/usePost"
import { keepPreviousData, useQueries, useQueryClient } from "@tanstack/react-query"
import { useTenantRequest, withReadTenant } from "@/lib/tenant-scope"
import { useMemo } from "react"
import { useSearch } from "@tanstack/react-router"
import i18n from "@/i18n/i18n"
import { isReversedRange } from "@/components/as-params/date-picker-range"
import { formatGrouped } from "@/lib/number-format"

export const KV2 = "checkout/kassa-v2"
export const KV2_OVERVIEW = `${KV2}/overview`
export const KV2_DRIVER_EXPENSES = `${KV2}/driver-expenses`
export const KV2_TRANSACTIONS = `${KV2}/transactions`
export const KV2_EXCEL = `${KV2}/transactions/excel`
export const KV2_EXPORTS = `${KV2}/exports`
export const KV2_INCOME = `${KV2}/income`
export const KV2_EXPENSE = `${KV2}/expense`
export const KV2_REQUESTS = `${KV2}/requests`
export const KV2_TRIPS = `${KV2}/trips`
export const KV2_TRIPS_SUMMARY = `${KV2}/trips/summary`
export const KV2_DRIVERS = `${KV2}/drivers`
export const KV2_CATEGORIES = `${KV2}/expense-categories`
export const VEHICLES_LIST = "vehicles"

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

export const useTripSummary = (opts?: { period?: boolean; open?: boolean; include?: number | null; enabled?: boolean }) => {
    const period = usePeriod()
    return useGet<TripSummary>(KV2_TRIPS_SUMMARY, {
        params: { ...(opts?.period === false ? {} : period), open: opts?.open ? 1 : undefined, include: opts?.include ?? undefined },
        enabled: opts?.enabled ?? true,
    })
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

export const n = (v: string | number | null | undefined) => Number(v ?? 0)

export const money = (v: number | string | null | undefined) => {
    return formatGrouped(n(v), { minus: "−" })
}

export const fmtDate = (iso: string | null | undefined) => {
    if (!iso) return "—"
    return formatTashkent(iso)
}

export const usePeriod = () => {
    const search = useSearch({ strict: false }) as { from_date?: string; to_date?: string; real?: string | number }
    // Teskari oraliq (from > to) backendda 400 beradi: KassaPeriodFilter URL ni tuzatguncha so'rovlar joriy oy bilan ketadi.
    const reversed = isReversedRange(search.from_date, search.to_date)
    const now = todayDate()
    const from_date = reversed ? format(startOfMonth(now), "yyyy-MM-dd") : search.from_date
    const to_date = reversed ? format(endOfMonth(now), "yyyy-MM-dd") : search.to_date
    return { from_date, to_date, real: String(search.real ?? "") === "1" ? "1" : undefined }
}

export const useKassaRoles = () => {
    const cashier = useHasAction("kassa_cashier_control" as never)
    return { cashier }
}

export const useRefreshKassa = () => {
    const qc = useQueryClient()
    return () =>
        qc.invalidateQueries({
            predicate: (q) => typeof q.queryKey[0] === "string" && (q.queryKey[0] as string).startsWith(KV2),
        })
}

// Backend sahifani 1000 qatorga kesadi (HeavyListPagination).
const TX_PAGE_SIZE = 1000

/**
 * «Tranzaksiyalar» yorlig'idagi son uchun davr tranzaksiyalarining HAMMASINI yuklamaymiz (72 500 yozuvda 74 so'rov, ~46 s).
 * Jadvalning o'zi serverdan sahifalab oladi. Son = server `count` − (aylanma yozuvlari) + (aylanmalar soni):
 * aylanma qatorlari jadvalda bittaga birlashtiriladi (mergeCloses), shuning uchun faqat `kind=yopish` yozuvlari
 * (barcha tranzaksiyaning kichik qismi) yuklanadi. Natija avvalgi hisob (oddiy + aylanmalar) bilan aynan teng.
 * `enabled=false` bo'lsa hech narsa yuklanmaydi (faqat tranzaksiyalar yorlig'i ochiq bo'lganda kerak — GARAJ-02-PERF-150).
 */
export const useTxTabCount = (period: { from_date?: string; to_date?: string }, enabled = true): number | undefined => {
    const { data: total } = useGet<Paged<KassaTx>>(KV2_TRANSACTIONS, { params: { ...period, page_size: 1 }, enabled })
    const params = { ...period, kind: "yopish", page_size: TX_PAGE_SIZE }
    const { data: first } = useGet<Paged<KassaTx>>(KV2_TRANSACTIONS, { params, enabled })
    const extraPages = enabled ? Math.max((first?.total_pages ?? 1) - 1, 0) : 0
    const rest = useQueries({
        queries: Array.from({ length: extraPages }, (_, i) => {
            const pageParams = { ...params, page: i + 2 }
            return {
                queryKey: buildQueryKey(KV2_TRANSACTIONS, pageParams),
                queryFn: (): Promise<Paged<KassaTx>> => getRequest(KV2_TRANSACTIONS, { params: pageParams }),
                staleTime: 1000 * 5 * 60,
                enabled,
            }
        }),
        combine: (results) => (results.every((r) => r.data) ? results.flatMap((r) => r.data!.results) : undefined),
    })
    if (!enabled || !total || !first || !rest) return undefined
    const closed = [...first.results, ...rest].filter((t) => t.close)
    const closes = new Set(closed.map((t) => t.close!.id))
    return (total.count ?? 0) - closed.length + closes.size
}

/** Kassa jadvalida bir martada ko'rsatiladigan "erkin" (kutilayotgan / qaytarish mumkin) so'rovlar soni; qolgani «Yana» tugmasi bilan. */
export const LOOSE_PAGE_SIZE = 100

/**
 * Kassa jadvalidagi "erkin" so'rovlar (aylanmaga biriktirilmagan kutilayotgan + o'zim rad etgan): serverda sahifalanadi
 * (`requests/?loose=1`, GARAJ-02-UI-161 / 05-UI-66 qoldig'i). Oldin hammasi (1000 talik sahifalar) yuklanardi: 20 000 so'rovda 21 so'rov,
 * 15 050 DOM qator. Endi `pages` ta sahifa (har biri LOOSE_PAGE_SIZE); jami son va kutilayotganlar soni serverdan (`count`, `pending_count`).
 * `kinds` — so'rov turlari bo'yicha filtr (server `kind=`); bo'sh massiv = hech narsa (so'rov yuborilmaydi).
 */
export const useLooseRequests = (opts?: { kinds?: string[]; pages?: number }) => {
    const period = usePeriod()
    const { scope, pending } = useTenantRequest(KV2_REQUESTS)
    const pages = opts?.pages ?? 1
    const kinds = opts?.kinds
    const none = !!kinds && kinds.length === 0
    const results = useQueries({
        queries: Array.from({ length: pages }, (_, i) => {
            const params = { ...period, loose: 1, page_size: LOOSE_PAGE_SIZE, page: i > 0 ? i + 1 : undefined, kind: kinds?.join(",") }
            const base = buildQueryKey(KV2_REQUESTS, params)
            return {
                queryKey: scope ? [...base, scope] : base,
                queryFn: (): Promise<Paged<KassaRequest>> => getRequest(KV2_REQUESTS, { ...withReadTenant(scope), params }),
                staleTime: 1000 * 5 * 60,
                enabled: !pending && !none,
                placeholderData: keepPreviousData,
            }
        }),
    })
    const datas = results.map((r) => r.data as Paged<KassaRequest> | undefined)
    const loaded = datas.every((d) => d)
    // Qatorlar massivi faqat ma'lumot haqiqatan o'zgarganda yangilanadi (jadval qatorlari qayta hisoblanmasin)
    const dataKey = results.map((r) => `${r.dataUpdatedAt}${r.isPlaceholderData ? "p" : ""}`).join("|") + (none ? "|none" : "")
    const rows = useMemo<KassaRequest[] | undefined>(() => {
        if (none) return []
        return datas.every((d) => d) ? datas.flatMap((d) => d!.results) : undefined
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dataKey])
    const first = datas[0]
    return {
        rows,
        loaded: none || loaded,
        count: none ? 0 : first?.count,
        pendingCount: none ? 0 : first?.pending_count,
        hasMore: !none && loaded && !!first && rows !== undefined && rows.length < (first.count ?? 0),
    }
}

export type ExpenseByCategory = { id: number | null; name: string | null; code: string | null; amount: number | string }

export type DriverExpense = { id: number | string; date: string; amount: number | string; category: string | null; driver: string | null; plate: string | null; trip: number | null; comment: string | null; loading?: string | null; unloading?: string | null; order_date?: string | null }

export const useOverview = () => useGet<Overview>(KV2_OVERVIEW, { params: usePeriod() })

export const useKassaPost = (onDone?: () => void) => {
    const refresh = useRefreshKassa()
    return usePost({
        onSuccess: () => {
            refresh()
            onDone?.()
        },
        meta: { skipGlobalError: true },
    })
}

export const useKassaPatch = (onDone?: () => void) => {
    const refresh = useRefreshKassa()
    return usePatch({
        onSuccess: () => {
            refresh()
            onDone?.()
        },
        meta: { skipGlobalError: true },
    })
}

export const useKassaDelete = (onDone?: () => void) => {
    const refresh = useRefreshKassa()
    return useDelete({
        onSuccess: () => {
            refresh()
            onDone?.()
        },
        meta: { skipGlobalError: true },
    })
}

export const errorText = (e: any): string => {
    const d = e?.response?.data
    if (!d) return i18n.t("messages.error")
    if (typeof d === "string") return d.slice(0, 200)
    if (d.detail) return String(d.detail)
    const first = Object.values(d)[0]
    if (Array.isArray(first)) return String(first[0])
    if (typeof first === "string") return first
    return i18n.t("messages.error")
}
