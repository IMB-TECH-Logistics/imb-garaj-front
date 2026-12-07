import { Card, CardContent } from "@/components/ui/card"
import { formatMoney } from "@/lib/format-money"
import { cn } from "@/lib/utils"
import { useNavigate } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"
import { KassaPeriodFilter } from "./period-filter"
import { ReactNode } from "react"
import { n, usePeriod, Overview } from "./api"
import { num, useKontragentSummary } from "@/pages/home/kontragent/api"
import { useVstFinance } from "@/hooks/use-vst-finance"
import { LegacySummaryPanel } from "./summary-panel-legacy"

const Line = ({ label, value, strong, sub, tone, onClick, active }: { label: ReactNode; value: number | string | null | undefined; strong?: boolean | undefined; sub?: boolean | undefined; tone?: "green" | "red" | undefined; onClick?: (() => void) | undefined; active?: boolean | undefined }) => {
    const { t } = useTranslation()
    return (
    <div
        onClick={onClick}
        role={onClick ? "button" : undefined}
        className={cn(
            "flex items-center justify-between gap-2",
            sub && "pl-3 text-muted-foreground",
            onClick && "cursor-pointer rounded-md -mx-1.5 px-1.5 py-0.5 hover:bg-muted/80",
            onClick && sub && "pl-4",
            active && "bg-primary/15 ring-1 ring-inset ring-primary",
        )}
    >
        <span className={cn(strong ? "font-semibold text-foreground" : "", sub ? "text-xs" : "text-sm")}>{label}</span>
        <span className={cn("tabular-nums whitespace-nowrap", strong ? "font-semibold" : "", sub ? "text-xs" : "text-sm", tone === "green" && "text-green-600", tone === "red" && "text-destructive")}>
            {formatMoney(n(value))} {t("page.som")}
        </span>
    </div>
    )
}

const Box = ({ children, className }: { children: ReactNode; className?: string | undefined }) => (
    <div className={cn("rounded-lg border p-3 flex flex-col gap-1.5", className)}>{children}</div>
)

export type Exp = { key: string; kind: "fuel" | "other" | "trip_cash" | "salary"; label: string; amount: number }

type SummaryPanelProps = {
    sm: Overview["summary"] | undefined
    ov: Overview | undefined
    drivers: Overview["drivers"]
    from_date: ReturnType<typeof usePeriod>["from_date"]
    view: string
    driver: number | null
    lineProps: (g: string, labelKey: string) => { onClick: () => void; active: boolean }
    expProps: (e: Exp) => { onClick: () => void; active: boolean }
    expenseLines: { key: string; kind: Exp["kind"]; label: string; amount: number }[]
    setDriver: (v: number) => void
    setView: (v: "driver") => void
}

const VstSummaryPanel = ({ sm, ov, drivers, from_date, view, driver, lineProps, expProps, expenseLines, setDriver, setView }: SummaryPanelProps) => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { to_date } = usePeriod()
    const { data: finance } = useKontragentSummary(true, to_date)
    const supplierDebts = finance?.suppliers ?? []
    const byType = sm?.income_by_type
    const kf = sm?.kassa
    const openSuppliers = () => navigate({ to: "/ombor", search: { section: "suppliers" } as never })
    return (
        <Card className="lg:h-full min-h-0 overflow-hidden">
            <CardContent className="p-3 flex flex-col gap-3 h-full min-h-0 overflow-y-auto">
                <KassaPeriodFilter />

                {from_date && (
                    <Box className="bg-muted/40 border-muted-foreground/30">
                        <Line strong label={t("fin.kv2.opening_balance")} value={sm?.opening} tone={n(sm?.opening) < 0 ? "red" : undefined} />
                    </Box>
                )}
                <Box className="bg-green-600/5 border-green-600/30">
                    <Line strong tone="green" label={t("kassa.report_income")} value={kf?.income.total ?? sm?.income.total} />
                    <Line sub label={t("fin.kv2.vst_trip_payment")} value={byType?.vst ?? 0} {...lineProps("in_vst", "fin.kv2.vst_trip_payment")} />
                    <Line sub label={t("fin.kv2.drivers_handed_over")} value={kf?.income.drivers ?? 0} {...lineProps("drv_returned", "fin.kv2.drivers_handed_over")} />
                    {!!n(kf?.income.trips_direct) && <Line sub label={t("fin.kv2.trip_cash_direct")} value={kf?.income.trips_direct} {...lineProps("in_trips_direct", "fin.kv2.trip_cash_direct")} />}
                    <Line sub label={t("fin.kv2.vst_investor_income")} value={byType?.investor ?? sm?.income.external} {...lineProps(byType ? "in_investor" : "in_external", "fin.kv2.vst_investor_income")} />
                    <Line sub label={t("fin.kv2.investor_loans")} value={byType?.other ?? 0} {...lineProps("in_other", "fin.kv2.investor_loans")} />
                    {!!n(kf?.income.reversals) && <Line sub label={t("fin.kv2.reversed_expenses")} value={kf?.income.reversals} {...lineProps("in_reversals", "fin.kv2.reversed_expenses")} />}
                    {!!n(kf?.income.other) && <Line sub label={t("fin.kv2.other_income")} value={kf?.income.other} />}
                </Box>
                <Box className="bg-red-600/5 border-red-600/30">
                    <Line strong tone="red" label={t("fin.kv2.kassa_outcome")} value={-n(kf?.outcome.total)} />
                    <Line sub label={t("fin.kv2.advance_given")} value={-n(kf?.outcome.avans)} {...lineProps("out_avans", "fin.kv2.advance_given")} />
                    {!!n(kf?.outcome.farq) && <Line sub label={t("fin.kv2.close_given")} value={-n(kf?.outcome.farq)} {...lineProps("out_farq", "fin.kv2.close_given")} />}
                    {kf?.outcome.oylik !== undefined && <Line sub label={t("table.monthly_salary")} value={-n(kf.outcome.oylik)} {...lineProps("out_oylik", "table.monthly_salary")} />}
                    <Line sub label={t("fin.kv2.non_trip_expenses")} value={-n(sm?.other_expense?.total ?? sm?.expense.garaj)} {...lineProps("out_nontrip", "fin.kv2.non_trip_expenses")} />
                    <div className="pl-3 flex flex-col gap-1.5">
                        <Line sub label={t("fin.kv2.vst_repair_expense")} value={-n(sm?.other_expense?.garaj ?? sm?.expense.garaj)} {...lineProps("out_garaj", "fin.kv2.vst_repair_expense")} />
                        <Line sub label={t("fin.kv2.warehouse_expense")} value={-n(sm?.other_expense?.ombor)} {...lineProps("out_ombor", "fin.kv2.warehouse_expense")} />
                        <Line sub label={t("fin.kv2.office_expenses")} value={-n(sm?.other_expense?.ofis)} {...lineProps("out_ofis", "fin.kv2.office_expenses")} />
                        <Line sub label={t("fin.kv2.vehicle_expenses")} value={-n(sm?.other_expense?.chiqim)} {...lineProps("out_chiqim", "fin.kv2.vehicle_expenses")} />
                        {/* G-67: turi belgilanmagan eski chiqim — yuqoridagi jami ichida; kassa.outcome.other ga kirmaydi */}
                        {!!n(sm?.other_expense?.unclassified) && <Line sub label={t("fin.kv2.unclassified_expense")} value={-n(sm?.other_expense?.unclassified)} />}
                    </div>
                    {!!n(kf?.outcome.reversals) && <Line sub label={t("fin.kv2.reversed_incomes")} value={-n(kf?.outcome.reversals)} {...lineProps("out_reversals", "fin.kv2.reversed_incomes")} />}
                    {!!n(kf?.outcome.other) && <Line sub label={t("fin.kv2.other_expenses")} value={-n(kf?.outcome.other)} />}
                </Box>
                <Box className="bg-muted/30 border-muted-foreground/20">
                    <Line strong label={t("fin.kv2.driver_pocket_expenses")} value={-n(sm?.expense.cash)} />
                    {expenseLines.map((l) => (
                        <Line
                            key={l.key}
                            sub
                            label={l.label}
                            value={-l.amount}
                            {...expProps({ key: l.key, kind: l.kind, label: l.label, amount: -l.amount })}
                        />
                    ))}
                    {!!n(sm?.expense.salary_cash) && <Line sub label={t("table.monthly_salary")} value={-n(sm?.expense.salary_cash)} />}
                </Box>
                <Box className="bg-amber-500/5 border-amber-500/30">
                    <Line strong label={t("suppliers.kassa_debt")} value={num(finance?.supplier_debt)} onClick={openSuppliers} />
                    <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto -mr-2 pr-2">
                        {supplierDebts.map((r) => (
                            <Line key={r.id} sub label={r.name} value={num(r.debt)} onClick={openSuppliers} />
                        ))}
                    </div>
                </Box>
                <Box className="bg-primary/5 border-primary/30">
                    <Line strong label={t("fin.kv2.closing_balance")} value={sm?.closing ?? ov?.balance} tone={n(sm?.closing ?? ov?.balance) < 0 ? "red" : undefined} {...lineProps("all", "fin.kv2.cash_balance")} />
                    <Line sub label={t("fin.kv2.drivers_holding", { count: drivers.length })} value={ov?.drivers_total} />
                    <Line sub label={t("fin.kv2.col_sum")} value={n(sm?.closing ?? ov?.balance) + n(ov?.drivers_total)} />
                </Box>

                <div className="rounded-lg border border-muted-foreground/20 bg-muted/20 p-3 flex flex-col min-h-0">
                    <div className="flex items-center justify-between mb-2 pb-2 border-b border-muted-foreground/20">
                        <p className="text-sm font-medium text-muted-foreground">{t("fin.kv2.drivers_holding", { count: drivers.length })}</p>
                        <span className="text-sm font-semibold tabular-nums">{formatMoney(n(ov?.drivers_total))}</span>
                    </div>
                    <div className="space-y-0.5 max-h-[480px] overflow-y-auto -mr-2 pr-2">
                        {drivers.map((d, i) => (
                            <div
                                key={d.id}
                                onClick={() => { setDriver(d.id); setView("driver") }}
                                className={cn(
                                    "py-1.5 -mx-2 px-2 rounded-md cursor-pointer hover:bg-muted/80",
                                    driver === d.id && view === "driver" && "bg-primary/10",
                                )}
                            >
                                <div className="flex items-center justify-between">
                                    <span className="text-sm flex items-center gap-2 min-w-0 flex-1">
                                        <span className="text-xs text-muted-foreground w-4 text-right shrink-0">{i + 1}</span>
                                        <span className="truncate" title={d.name}>{d.name}</span>
                                        {d.dismissed && <span className="text-[10px] rounded bg-red-500/10 text-red-600 px-1.5 py-0.5 whitespace-nowrap shrink-0">{t("dismiss.badge")}</span>}
                                        {d.plate && <span className="text-xs text-muted-foreground whitespace-nowrap shrink-0">{d.plate}</span>}
                                    </span>
                                    <span className={cn("text-sm font-medium tabular-nums whitespace-nowrap shrink-0 pl-3", n(d.balance) < 0 && "text-destructive")}>{formatMoney(n(d.balance))}</span>
                                </div>
                                {!!n(d.unconfirmed_salary) && (
                                    <div className="pl-6 mt-0.5 space-y-0.5 text-xs text-muted-foreground">
                                        <div className="flex justify-between gap-3">
                                            <span>{t("fin.kv2.unconfirmed_expense")}</span>
                                            <span className="tabular-nums text-destructive">-{formatMoney(n(d.unconfirmed_salary))}</span>
                                        </div>
                                        <div className="flex justify-between gap-3">
                                            <span>{t("fin.kv2.unconfirmed_left")}</span>
                                            <span className={cn("tabular-nums font-medium text-foreground", n(d.unconfirmed_left) < 0 && "text-destructive")}>{formatMoney(n(d.unconfirmed_left))}</span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))}
                        {!drivers.length && <p className="text-xs text-muted-foreground">{t("fin.kv2.no_trips_yet")}</p>}
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}

export const SummaryPanel = (props: SummaryPanelProps) => {
    const vst = useVstFinance()
    return vst ? <VstSummaryPanel {...props} /> : <LegacySummaryPanel {...props} />
}
