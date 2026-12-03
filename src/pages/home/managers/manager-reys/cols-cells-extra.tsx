import type { ManagerOrders } from "@/types/managers"
import type { TFunction } from "i18next"
import { legsOf } from "./cols-helpers"
import type { ColumnsOpts } from "./cols-cells"
import { Banknote } from "lucide-react"
import { formatMoney } from "@/lib/format-money"
import type { EmptyLeg } from "./empty-leg-pay-modal"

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
