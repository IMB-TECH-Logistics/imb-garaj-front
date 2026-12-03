import { Badge } from "@/components/ui/badge"
import { formatMoney } from "@/lib/format-money"
import { cn } from "@/lib/utils"
import { ColumnDef } from "@tanstack/react-table"
import { useMemo } from "react"
import { useTranslation } from "react-i18next"
import { KassaTrip, money, n, STATUS, TripStatus } from "./api"
import { advanceFrom, requestRow, tripPeriod } from "./kassa-rows"
import { Money, Part } from "./table-cells"

const TRIP_STATUS: Record<TripStatus, [string, "orange" | "default" | "secondary" | "destructive"]> = {
    avans_kutilmoqda: ["fin.kv2.trip_st_advance_pending", "orange"],
    avans_rad_etildi: ["fin.kv2.trip_st_advance_rejected", "destructive"],
    yolda: ["status.on_road", "default"],
    yopilmoqda: ["fin.kv2.trip_st_closing_pending", "orange"],
    rad_etildi: ["fin.kv2.trip_st_closing_rejected", "destructive"],
    yopildi: ["fin.kv2.trip_st_closed", "secondary"],
}


export const useTripColumns = () => {
    const { t } = useTranslation()
    return useMemo<ColumnDef<KassaTrip>[]>(
        () => [
            {
                header: t("fin.kv2.turnover_period"),
                id: "period",
                cell: ({ row }) => <span className="whitespace-nowrap tabular-nums">{tripPeriod(row.original.start, row.original.end, t("fin.kv2.ongoing"))}</span>,
            },
            {
                header: t("fin.kv2.col_vehicle_driver"),
                accessorKey: "plate",
                cell: ({ row }) => (
                    <div className="flex flex-col">
                        <span className="whitespace-nowrap tabular-nums">{row.original.plate || "—"}</span>
                        <span className="text-xs text-muted-foreground block truncate max-w-48" title={row.original.driver_name || undefined}>{row.original.driver_name || "—"}</span>
                    </div>
                ),
            },
            {
                header: t("fin.kv2.given_advance"),
                id: "given",
                cell: ({ row }) => {
                    const tr = row.original
                    return (
                        <div className="flex flex-col">
                            <Part v={tr.given} sign="-" />
                            {tr.avans_request && (
                                <span className={cn("text-xs whitespace-nowrap", tr.avans_request.status === STATUS.REJECTED ? "text-destructive" : "text-orange-500")}>
                                    {tr.avans_request.status === STATUS.REJECTED ? t("fin.kv2.advance_rejected_lbl") : t("fin.kv2.advance_requested_lbl")}: {money(tr.avans_request.amount)} · {advanceFrom(tr.avans_request, t("fin.kv2.from_kassa"))}
                                </span>
                            )}
                        </div>
                    )
                },
            },
            {
                header: t("table.status"),
                id: "status",
                cell: ({ row }) => {
                    const tr = row.original
                    const [label, variant] = TRIP_STATUS[tr.status] ?? [String(tr.status), "secondary"]
                    return (
                        <div className="flex flex-col gap-0.5">
                            <Badge variant={variant} className="w-fit whitespace-nowrap">{t(label)}</Badge>
                            {tr.status === "rad_etildi" && tr.close_request?.rejected_comment && (
                                <span className="text-xs text-muted-foreground max-w-48">{tr.close_request.rejected_comment}</span>
                            )}
                            {tr.status === "yopildi" && !!n(tr.left_after_close) && (
                                <span className="text-xs text-destructive max-w-56" title={t("fin.kv2.left_after_close_hint")}>
                                    {t("fin.kv2.left_after_close", { amount: money(n(tr.left_after_close)) })}
                                </span>
                            )}
                            {tr.status === "avans_rad_etildi" && tr.avans_request?.rejected_comment && (
                                <span className="text-xs text-muted-foreground max-w-48">{tr.avans_request.rejected_comment}</span>
                            )}
                        </div>
                    )
                },
            },
            {
                header: t("fin.kv2.col_total"),
                id: "net",
                cell: ({ row }) => {
                    const q = row.original.close_request
                    const salary = n(row.original.salary_paid)
                    if (!q && row.original.status === "yopildi") {
                        const carried = n(row.original.carried)
                        return (
                            <div className="flex flex-col">
                                {carried ?
                                    <Money v={Math.abs(carried)} dir={carried > 0 ? "in" : "out"} />
                                :   <span className="font-semibold tabular-nums whitespace-nowrap">{formatMoney(Math.abs(n(row.original.close_amount)))}</span>}
                                {!!carried && (
                                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                                        {carried > 0 ? t("fin.kv2.takes") : t("fin.kv2.gives")} · {t("fin.kv2.carried_next")}
                                    </span>
                                )}
                                <span className="text-xs text-muted-foreground whitespace-nowrap">
                                    {salary ? t("fin.kv2.settled_salary_only", { amount: money(salary) }) : carried ? "" : t("fin.kv2.settled_zero")}
                                </span>
                            </div>
                        )
                    }
                    if (!q) return <span className="text-muted-foreground">—</span>
                    const r = requestRow(q)
                    return (
                        <div className="flex flex-col">
                            <Money v={r.amount} dir={r.dir} />
                            <span className="text-xs text-muted-foreground whitespace-nowrap underline decoration-dotted underline-offset-2">
                                {r.dir === "in" ? t("fin.kv2.takes") : t("fin.kv2.gives")}
                            </span>
                        </div>
                    )
                },
            },
        ],
        [t],
    )
}
