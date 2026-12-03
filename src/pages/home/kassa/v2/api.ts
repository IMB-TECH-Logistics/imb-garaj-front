import type { ErrorLike } from "@/lib/api-error"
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
import { Overview, KassaTx, KassaRequest, TripSummary, Paged } from "./api-types"

export { KIND_LABEL_KEY, KIND_DIR, EXPENSE_TYPE_LABEL_KEY, WAREHOUSES, STATUS } from "./api-types"
export type { Dir, RequestKind, ExpenseType, TripStatus, Overview, KassaTx, KassaRequest, KassaTrip, TripSummary, CloseBreakdown, ClosePreview, LedgerRow, Paged, ExpenseByCategory, DriverExpense } from "./api-types"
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

export const useTripSummary = (opts?: { period?: boolean | undefined; open?: boolean | undefined; include?: number | null | undefined; enabled?: boolean | undefined }) => {
    const period = usePeriod()
    return useGet<TripSummary>(KV2_TRIPS_SUMMARY, {
        params: { ...(opts?.period === false ? {} : period), open: opts?.open ? 1 : undefined, include: opts?.include ?? undefined },
        enabled: opts?.enabled ?? true,
    })
}


export const n = (v: string | number | null | undefined) => Number(v ?? 0)

export const money = (v: number | string | null | undefined) => {
    return formatGrouped(n(v))
}

export const fmtDate = (iso: string | null | undefined) => {
    if (!iso) return "—"
    return formatTashkent(iso)
}

export const usePeriod = () => {
    const search = useSearch({ strict: false }) as { from_date?: string | undefined; to_date?: string | undefined; real?: string | number | undefined }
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
export const useTxTabCount = (period: { from_date?: string | undefined; to_date?: string | undefined }, enabled = true): number | undefined => {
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
export const useLooseRequests = (opts?: { kinds?: string[] | undefined; pages?: number | undefined }) => {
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


export const useOverview = () => useGet<Overview>(KV2_OVERVIEW, { params: usePeriod() })

export const useKassaPost = (onDone?: () => void) => {
    const refresh = useRefreshKassa()
    return usePost<unknown, { new_trip?: number | string | undefined; status?: string | undefined }>({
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

export const errorText = (e: unknown): string => {
    const d = (e as ErrorLike | undefined)?.response?.data as Record<string, unknown> | string | undefined
    if (!d) return i18n.t("messages.error")
    if (typeof d === "string") return d.slice(0, 200)
    if (d.detail) return String(d.detail)
    const first = Object.values(d)[0]
    if (Array.isArray(first)) return String(first[0])
    if (typeof first === "string") return first
    return i18n.t("messages.error")
}
