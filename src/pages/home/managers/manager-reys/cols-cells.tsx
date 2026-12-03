import { Badge } from "@/components/ui/badge"
import { Banknote, Copy, MapPin } from "lucide-react"
import { Link } from "@tanstack/react-router"
import { toast } from "sonner"
import { formatMoney } from "@/lib/format-money"
import { format } from "date-fns"
import { STATUS_TRIP } from "../managers-trips/cols"
import type { EmptyLeg } from "./empty-leg-pay-modal"
import type { ExtraPayTarget } from "./extra-pay-modal"
import { formatFuel } from "@/pages/home/route-norms/format"
import type { ManagerOrders } from '@/types/managers'
import { sumMoney } from "@/lib/money-math"
import { ACTIVITY_COLORS, EMPTY_RUN_COLOR, STATUS_COLORS, isGarajOrTamirActivity, legsOf, startOf, tashkentDay } from "./cols-helpers"

import type { TFunction } from "i18next"
export type ColumnsOpts = {
    onImageClick?: (images: { id: number; image: string }[]) => void
    onLegPay?: (leg: EmptyLeg) => void
    onExtraPay?: (target: ExtraPayTarget) => void
    locked?: boolean
    canEditPoints?: boolean
    vehicleId?: number
}

export const activityCell = (order: ManagerOrders, t: TFunction) => {
    const activity = order?.activity
    const colorClass =
        ACTIVITY_COLORS[activity] ||
        "bg-gray-500/10 text-gray-500 border-gray-200"
    const type = order?.type
    const isLeg = !!(order as any).__leg
    if (isLeg || (activity === 1 && type === 2)) {
        return (
            <Badge variant="outline" className={`whitespace-nowrap ${EMPTY_RUN_COLOR}`}>
                {t("trips.managers.empty_run")}
            </Badge>
        )
    }
    return (
        <Badge variant="outline" className={`whitespace-nowrap ${colorClass}`}>
            {order?.activity_display || "-"}
        </Badge>
    )
}

export const statusCell = (order: ManagerOrders, t: TFunction) => {
    const status = order?.status
    if (order?.activity === 4 || isGarajOrTamirActivity(order?.activity)) return "-"
    if (status === -1) {
        return (
            <Badge
                variant="outline"
                className="bg-amber-500/10 text-amber-600 border-transparent"
            >
                {t("reys_confirm.short")}
            </Badge>
        )
    }
    const statusBadge = STATUS_TRIP[status] ? (
        <Badge variant="outline" className={`whitespace-nowrap ${STATUS_COLORS[status] ?? ""}`}>
            {t(STATUS_TRIP[status])}
        </Badge>
    ) : "-"
    const canceledAt = order?.logistics_canceled_at
    const logisticsBadge = canceledAt ? (
        <Badge
            variant="outline"
            title={t("trips.reys_cols.logistics_canceled_hint", { date: format(new Date(canceledAt), "dd.MM.yyyy HH:mm") })}
            className="whitespace-nowrap bg-red-500/10 text-red-600 border-transparent"
        >
            {t("trips.reys_cols.logistics_canceled")}
        </Badge>
    ) : null
    if (logisticsBadge) {
        return (
            <div className="flex flex-wrap items-center gap-1">
                {statusBadge}
                {logisticsBadge}
            </div>
        )
    }
    return statusBadge
}

export const paymentTypeCell = (order: ManagerOrders, t: TFunction, paymentTypeNames: Map<number, string>) => {
    const names = [
        ...new Set(
            (order.incomes ?? [])
                .map((i) => (i.payment_type ? paymentTypeNames.get(i.payment_type) : undefined))
                .filter(Boolean),
        ),
    ]
    if (!names.length) return <span className="text-muted-foreground">—</span>
    const kassa = (order.incomes ?? []).filter((i) => i.cash_receiver === "kassa")
    if (!kassa.length) return <span className="whitespace-nowrap">{names.join(", ")}</span>
    return (
        <div className="flex flex-col gap-1">
            <span className="whitespace-nowrap">{names.join(", ")}</span>
            {kassa.map((i) => {
                const st = i.kassa_request?.status
                const tone =
                    st === "accepted" ? "bg-green-500/10 text-green-600" :
                    st === "rejected" ? "bg-red-500/10 text-red-600" :
                    "bg-amber-500/10 text-amber-600"
                return (
                    <Badge
                        key={i.id}
                        variant="outline"
                        className={`w-fit whitespace-nowrap border-transparent ${tone}`}
                        title={st === "rejected" ? i.kassa_request?.rejected_comment ?? undefined : undefined}
                    >
                        {t("trips.reys_cols.receiver_kassa")} · {t(`trips.reys_cols.kassa_${st ?? "pending"}`)}
                    </Badge>
                )
            })}
        </div>
    )
}

export const externalIdCell = (order: ManagerOrders, t: TFunction) => {
    const extId = order.external_id
    if (!extId || String(extId).startsWith("garaj:")) return <span className="text-muted-foreground">—</span>
    return (
        <span
            className="inline-flex items-center gap-1 cursor-pointer text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
            onClick={(e) => {
                e.stopPropagation()
                navigator.clipboard.writeText(String(extId))
                toast.success(t("trips.reys_cols.copied", { id: extId }))
            }}
        >
            <Copy width={14} className="shrink-0" />
            {extId}
        </span>
    )
}

export const distanceCell = (order: ManagerOrders, t: TFunction) => {
    const legs = legsOf(order)
    if (!legs.length) {
        const km = order.distance_km
        return km != null ? (
            <span className="whitespace-nowrap tabular-nums">{formatMoney(Math.round(Number(km)))} {t("trips.units.km")}</span>
        ) : (
            <span className="text-muted-foreground">—</span>
        )
    }
    const own = (order as any).__leg ? null : order.distance_km
    const known = [...legs.map((l) => l.km ?? l.distance_km), own].filter((v): v is number => v != null)
    const km = known.length ? sumMoney(known) : null
    const manual = legs.some((l) => l.distance_km_manual != null)
    const gps = legs.map((l) => (l.distance_km != null ? formatMoney(Math.round(Number(l.distance_km))) : "—")).join(" + ")
    return (
        <span
            className="whitespace-nowrap tabular-nums"
            title={manual ? `GPS: ${gps} ${t("trips.units.km")}` : undefined}
        >
            {km != null ? <>{formatMoney(Math.round(Number(km)))} {t("trips.units.km")}{manual ? " *" : ""}</> : "—"}
        </span>
    )
}

export const fuelCell = (order: ManagerOrders, t: TFunction) => {
    const r = order as any
    if (r.__idle) return <span className="text-muted-foreground">—</span>
    const legs = legsOf(order)
    const parts = [...legs, ...(r.__leg ? [] : [order])]
    const state = parts.find((p) => p.fuel_state)?.fuel_state
    const estimated = state === "pending"
    const known = parts.map((p) => p.fuel_amount).filter((v): v is number => v != null)
    if (!known.length) {
        return (
            <span className="text-muted-foreground" title={estimated ? t("trips.fuel.pending") : undefined}>
                —
            </span>
        )
    }
    const amount = sumMoney(known)
    const fuelType = parts.find((p) => p.fuel_type)?.fuel_type
    const unreliable = parts.some((p) => p.fuel_state === "unreliable")
    return (
        <span
            className={`whitespace-nowrap tabular-nums${unreliable ? " text-amber-600" : ""}${estimated ? " text-muted-foreground" : ""}`}
            title={estimated ? t("trips.fuel.estimated") : undefined}
        >
            {estimated ? "≈ " : ""}
            {formatFuel(t, fuelType, amount)}
        </span>
    )
}

export const extraPayCell = (order: ManagerOrders, t: TFunction, opts: ColumnsOpts | undefined) => {
    const r = order as any
    const payButton = (title: string, disabled: boolean, onClick: () => void) => (
        <button
            type="button"
            disabled={disabled}
            title={disabled ? t("trips.reys_cols.trip_locked") : title}
            className="text-primary transition-colors hover:text-primary/80 disabled:cursor-not-allowed disabled:opacity-40"
            onClick={(e) => {
                e.stopPropagation()
                onClick()
            }}
        >
            <Banknote size={16} />
        </button>
    )
    const amountOf = (value: unknown) =>
        value != null && Number(value) > 0 ? (
            <span className="whitespace-nowrap font-medium text-green-600 tabular-nums">
                {formatMoney(Number(value))}
            </span>
        ) : null

    if (r.__idle) {
        const leg = r.__idleLeg as EmptyLeg | undefined
        if (!leg) return <span className="text-muted-foreground">—</span>
        return (
            <div className="flex items-center gap-2" title={leg.idle_payment_comment ?? undefined}>
                {amountOf(leg.idle_payment_amount)}
                {opts?.onExtraPay && leg.id != null &&
                    payButton(t("trips.reys_cols.idle_pay"), !!leg.locked || !!leg.salary_paid_at, () =>
                        opts.onExtraPay?.({
                            kind: "idle",
                            id: leg.id as number,
                            title: t("trips.reys_cols.idle_pay"),
                            route: leg.from_place || "—",
                            amount: leg.idle_payment_amount,
                            comment: leg.idle_payment_comment,
                        }),
                    )}
            </div>
        )
    }

    const legs = legsOf(order)
    const isOrder = !r.__leg && !r.__garage
    if (!legs.length && !isOrder) return <span className="text-muted-foreground">—</span>
    return (
        <div className="flex flex-col gap-1 not-italic">
            {legs.map((leg) => {
                if (r.__merged && isOrder && !(Number(leg.payment_amount) > 0)) return null
                const route = `${leg.from_place || t("trips.empty_leg.turnover_start")} → ${leg.to_place || "—"}`
                return (
                    <div key={leg.id ?? leg.before_order ?? leg.start} className="flex items-center gap-2">
                        {amountOf(leg.payment_amount)}
                        {opts?.onLegPay && leg.id != null &&
                            payButton(
                                legs.length > 1
                                    ? `${t("trips.reys_cols.empty_run_pay")}: ${route}`
                                    : t("trips.reys_cols.empty_run_pay"),
                                !!leg.locked || !!leg.salary_paid_at,
                                () => opts.onLegPay?.(leg),
                            )}
                    </div>
                )
            })}
            {isOrder && (
                <div className="flex items-center gap-2" title={r.extra_pay_comment ?? undefined}>
                    {amountOf(r.extra_pay_amount)}
                    {opts?.onExtraPay &&
                        payButton(t("trips.reys_cols.extra_pay_title"), !!r.extra_pay_paid_at || !!opts?.locked, () =>
                            opts.onExtraPay?.({
                                kind: "order",
                                id: r.id,
                                title: t("trips.reys_cols.extra_pay_title"),
                                route: r.activity === 1
                                    ? `${r.loading_name ?? "—"} → ${r.unloading_name ?? "—"}`
                                    : `${r.loading_name ?? "—"} — ${r.activity === 4 ? t("status.idle_stop") : r.activity_display ?? ""}`,
                                amount: r.extra_pay_amount,
                                comment: r.extra_pay_comment,
                            }),
                        )}
                </div>
            )}
        </div>
    )
}

export const gpsCell = (order: ManagerOrders, t: TFunction, opts: ColumnsOpts | undefined) => {
    const r = order as any
    const vehicle = opts?.vehicleId ?? r.vehicle
    const start = startOf(order)
    if (r.__leg || r.__idle || r.__garage || !vehicle || !start) {
        return <span className="text-muted-foreground">—</span>
    }
    const from = tashkentDay(start)
    const to = tashkentDay(order.completed_time ?? Date.now())
    return (
        <Link
            to="/monitoring"
            search={{ gpsveh: vehicle, hdays: `${from}_${to >= from ? to : from}`, hreys: r.id, hcolor: "trip" } as any}
            title={t("trips.reys_cols.open_on_monitoring")}
            className="inline-flex text-primary transition-colors hover:text-primary/80"
            onClick={(e) => e.stopPropagation()}
        >
            <MapPin size={16} />
        </Link>
    )
}
