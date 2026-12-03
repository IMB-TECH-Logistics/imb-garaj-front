import { ColumnDef } from "@tanstack/react-table"
import { useMemo } from "react"
import { formatMoney } from "@/lib/format-money"
import { useTranslation } from "react-i18next"
import { subMoney } from "@/lib/money-math"

// At most two figures after the decimal comma, trailing zeros trimmed.
const round2 = (v: unknown) => Number((Number(v ?? 0) || 0).toFixed(2))

const toNum = (v: unknown) => Number(v ?? 0) || 0

export interface OrderTripType {
    date: string
    expense: number | string | null
    salary_expense?: number | string | null | undefined
    fuel_expense?: number | string | null | undefined
    loading_name: string
    unloading_name: string
    cargo_type_name: string | null
    load_at?: string | null | undefined
    client_name: string | null
    income: number
    type: number
    total_mileage?: string | number | null | undefined
    fuel_consume?: string | number | null | undefined
    activity?: number | null | undefined
}

export interface TripDailyStatisticType {
    id: number
    other_expense: number | string | null
    start: string | null
    end: string | null
    hidden_order_count: number
    total_expense: number | null
    salary_expense?: number | string | null | undefined
    fuel_expense?: number | string | null | undefined
    other_salary?: number | string | null | undefined
    other_fuel?: number | string | null | undefined
    orders_fuel_consume?: number | string | null | undefined
    legs_fuel_consume?: number | string | null | undefined
    other_items?: { id: number; at: string; amount: number; category: string | null; comment: string }[] | undefined
    empty_legs?: { id: number; date: string; start: string; idle_start: string | null; minutes: number; payment: number; idle_payment: number; from_place: string | null; to_place: string | null; km: number | null; fuel_consume: number | null }[] | undefined
    other_income: number | string | null
    total_mileage: number
    start_mileage_image: string | null
    end_mileage_image: string | null
    fuel_consume: number
    orders_trip: OrderTripType[]
}

type Money = number | string | null

/** Barcha qator turlari uchun umumiy maydonlar. */
interface TripRowBase {
    id?: number | string | undefined
    date?: string | undefined
    start?: string | null | undefined
    trip_id?: number | undefined
    loading_name?: string | undefined
    unloading_name?: string | undefined
    client_name?: string | null | undefined
    total_mileage?: string | number | null | undefined
    fuel_consume?: string | number | null | undefined
    income?: number | string | null | undefined
    expense?: Money | undefined
    salary_expense?: Money | undefined
    fuel_expense?: Money | undefined
    rest_expense?: Money | undefined
    total_expense?: number | null | undefined
    other_notes?: { text: string; amount: number }[] | undefined
    /** Saralash kaliti (index.tsx da hisoblanadi). */
    _at?: number | undefined
}

export type TripOrderRow = TripRowBase &
    Omit<OrderTripType, "date" | "expense" | "income"> & {
        is_leg?: false | undefined
        is_residual?: false | undefined
        is_summary?: false | undefined
    }
export type TripLegRow = TripRowBase & { is_leg: true; is_residual?: false | undefined; is_summary?: false | undefined }
export type TripResidualRow = TripRowBase & { is_residual: true; is_leg?: false | undefined; is_summary?: false | undefined }
export type TripSummaryRow = TripRowBase & { trip_id: number; is_summary: true; is_leg?: false | undefined; is_residual?: false | undefined }

/** Reys / bo'sh yo'l (leg) / qoldiq (residual) / jami (summary) — `is_*` bayroqlari bo'yicha ajratiladi. */
export type TripRow = TripOrderRow | TripLegRow | TripResidualRow | TripSummaryRow

export const useOrderCols = (opts?: { onExpenseClick?: ((tripId: number, totalExpense?: number | null) => void) | undefined }) => {
    const { t } = useTranslation()
    const onExpenseClick = opts?.onExpenseClick
    return useMemo<ColumnDef<TripRow>[]>(
        () => [
            {
                header: t("form.date"),
                accessorKey: "date",
                size: 100,
                enableSorting: false,
                cell: ({ row }) => {
                    const data = row.original;
                    if (data.is_summary) return <span className="font-bold text-white">{t("page.total")}</span>
                    if (data.is_residual) return <span className="text-muted-foreground">—</span>
                    return <span className="font-medium text-muted-foreground">{data.date}</span>
                },
            },
            {
                header: t("table.direction"),
                accessorKey: "route",
                size: 200,
                enableSorting: false,
                cell: ({ row }) => {
                    const data = row.original;
                    if (data.is_summary) return null;
                    if (data.is_residual) {
                        return (
                            <span className="italic text-muted-foreground">
                                {t("page.turnover_detail")}
                            </span>
                        )
                    }
                    return (
                        <span>
                            {data.loading_name} - {data.unloading_name}
                        </span>
                    )
                },
            },
            {
                header: t("table.firm"),
                accessorKey: "client_name",
                size: 120,
                enableSorting: false,
                cell: ({ row }) => {
                    const data = row.original;
                    if (data.is_summary) return null;
                    if (data.is_leg) return <span className="italic text-muted-foreground">{data.client_name}</span>
                    return <span>{data.client_name || "—"}</span>
                },
            },
            {
                header: t("table.distance_km"),
                accessorKey: "total_mileage",
                size: 80,
                enableSorting: false,
                cell: ({ row }) => {
                    const data = row.original;
                    if (!data.is_summary) {
                        if (data.total_mileage == null) return <span className="text-muted-foreground">—</span>;
                        return <span>{round2(Number(data.total_mileage))} {t("fleet.units.km")}</span>
                    }
                    return <span className="font-bold text-white">{round2(data.total_mileage)} {t("fleet.units.km")}</span>
                },
            },
            {
                header: t("table.fuel_consumption"),
                accessorKey: "fuel_consume",
                size: 100,
                enableSorting: false,
                cell: ({ row }) => {
                    const data = row.original;
                    if (!data.is_summary) {
                        if (data.fuel_consume == null) return <span className="text-muted-foreground">—</span>;
                        return <span>{round2(Number(data.fuel_consume))}</span>
                    }
                    return <span className="font-bold text-white">{round2(data.fuel_consume)}</span>
                },
            },
            ...([
                ["salary_expense", "fleet.trip_salary"],
                ["fuel_expense", "fleet.trip_fuel"],
                ["rest_expense", "fleet.trip_other"],
            ] as const).map(([key, label]) => ({
                header: t(label),
                id: key,
                size: 110,
                enableSorting: false,
                cell: ({ row }: { row: { original: TripRow } }) => {
                    const data = row.original
                    const value = toNum(data[key])
                    if (!value) return <span className="text-muted-foreground">—</span>
                    const notes: { text: string; amount: number }[] = key === "rest_expense" && !data.is_summary ? (data.other_notes ?? []) : []
                    return (
                        <div className="flex flex-col">
                            <span className={`${data.is_summary ? "font-bold text-red-500" : "font-medium text-red-600"} whitespace-nowrap`}>{formatMoney(value)}</span>
                            {notes.map((n, i) => (
                                <span key={i} className="text-xs text-muted-foreground leading-tight max-w-48 break-words">
                                    {n.text}
                                    {notes.length > 1 && <> · {formatMoney(n.amount)}</>}
                                </span>
                            ))}
                        </div>
                    )
                },
            })),
            {
                header: t("table.total_expense"),
                accessorKey: "total_expense",
                size: 120,
                enableSorting: false,
                cell: ({ row }) => {
                    const data = row.original;
                    if (!data.is_summary) {
                        const value = toNum(data.expense)
                        if (!value) {
                            return <span className="text-muted-foreground">—</span>
                        }
                        return (
                            <span className="font-medium text-red-600">
                                {formatMoney(value)}
                            </span>
                        )
                    }
                    const total = toNum(data.total_expense)
                    if (!total) {
                        return <span className="font-bold text-muted-foreground">—</span>
                    }
                    return (
                        <span
                            className="font-bold text-red-500 underline cursor-pointer hover:text-primary"
                            onClick={(e) => {
                                e.stopPropagation()
                                onExpenseClick?.(data.trip_id, data.total_expense)
                            }}
                        >
                            {formatMoney(total)}
                        </span>
                    )
                },
            },
            {
                header: t("table.total_income"),
                accessorKey: "income",
                size: 120,
                enableSorting: false,
                cell: ({ row }) => {
                    const data = row.original;
                    if (data.is_summary) {
                        return <span className="font-bold text-white">{formatMoney(data.income ?? 0)}</span>
                    }
                    return <span className="font-medium text-green-600">{formatMoney(data.income ?? 0)}</span>
                },
            },
            {
                header: t("table.profit"),
                id: "profit",
                size: 120,
                enableSorting: false,
                cell: ({ row }) => {
                    const data = row.original;
                    const expense = data.is_summary ? toNum(data.total_expense) : toNum(data.expense)
                    const profit = subMoney(toNum(data.income), expense)
                    if (!data.is_summary) {
                        return (
                            <span className={profit > 0 ? "font-medium text-green-600" : profit < 0 ? "font-medium text-red-600" : "text-muted-foreground"}>
                                {formatMoney(profit)}
                            </span>
                        )
                    }
                    return <span className={`font-bold ${profit > 0 ? "text-green-600" : profit < 0 ? "text-red-600" : "text-white"}`}>{formatMoney(profit)}</span>
                },
            },
        ],
        [t, onExpenseClick],
    )
}

export const useCostCols = useOrderCols
