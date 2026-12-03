import { ReactNode } from "react"
import { ColumnDef } from "@tanstack/react-table"
import { useTranslation } from "react-i18next"
import { Badge } from "@/components/ui/badge"
import { DataTable } from "@/components/ui/datatable"
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { displayAmountDraft, parseWholeAmount, sanitizeAmountDraft } from "@/lib/amount-input"
import { formatMoney } from "@/lib/format-money"
import { cn } from "@/lib/utils"
import { roundMoney } from "@/lib/number-format"
import { COMPACT, Row, minus, money, type EmptyLegSalary, type ExtraPaySalary, type ManualSalary, type Preview } from "./kassa-close-types"

export const trigger = "-mx-3 px-3 gap-2 rounded-md py-2.5 text-sm font-normal hover:no-underline"

export const line = (label: ReactNode, value: string) => (
        <span className="flex flex-1 items-center justify-between gap-3 text-left">
            <span className="flex items-center gap-1.5">{label}</span>
            <span className={cn("tabular-nums whitespace-nowrap", value.startsWith("+") && "text-green-600", value.startsWith("-") && "text-destructive")}>{value}</span>
        </span>
)

export function OutOfRangeWarning({ items }: { items: NonNullable<Preview["out_of_range"]> }) {
    const { t } = useTranslation()
    return (
        <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm space-y-1.5">
                <p className="font-medium text-destructive">
                    {t("trips.kclose.out_of_range_title", "Aylanma sanalaridan tashqaridagi yozuvlar bor — yakunlash uchun avval ularning sanasini to'g'rilang yoki kerakli aylanmaga o'tkazing")}
                </p>
                {items.map((r) => (
                    <div key={r.id} className="flex items-center justify-between gap-3">
                        <span className="min-w-0 truncate">
                            {r.date.split("-").reverse().join(".")} · {r.label}{r.comment ? ` · ${r.comment}` : ""}
                        </span>
                        <span className="tabular-nums whitespace-nowrap">{r.amount != null ? formatMoney(Number(r.amount)) : "—"}</span>
                    </div>
                ))}
        </div>
    )
}

export function SalaryExtraItems({ emptyLegs, emptyLegAmount, emptyLegCols, extraPay, extraPayAmount, extraPayCols, manualSalary, manualAmount, manualCols }: {
    emptyLegs?: EmptyLegSalary | null | undefined
    emptyLegAmount: number
    emptyLegCols: ColumnDef<EmptyLegSalary["legs"][number]>[]
    extraPay?: ExtraPaySalary | null | undefined
    extraPayAmount: number
    extraPayCols: ColumnDef<ExtraPaySalary["orders"][number]>[]
    manualSalary?: ManualSalary | null | undefined
    manualAmount: number
    manualCols: ColumnDef<ManualSalary["rows"][number]>[]
}) {
    const { t } = useTranslation()
    return (
        <>
                {emptyLegs && emptyLegAmount > 0 && (
                    <AccordionItem value="empty-legs" className="border-0">
                        <AccordionTrigger className={trigger}>
                            {line(
                                <>{emptyLegs.label || t("trips.managers.empty_run")}<Badge variant="outline" className="h-5 px-1.5">{emptyLegs.count}</Badge></>,
                                minus(emptyLegAmount),
                            )}
                        </AccordionTrigger>
                        <AccordionContent className="pb-3">
                            <div className="max-h-[38vh] overflow-y-auto">
                                <DataTable className={COMPACT} columns={emptyLegCols} data={emptyLegs.legs} numeration viewAll />
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                )}
                {extraPay && extraPayAmount > 0 && (
                    <AccordionItem value="extra-pay" className="border-0">
                        <AccordionTrigger className={trigger}>
                            {line(
                                <>{t("trips.reys_cols.extra_pay_list")}<Badge variant="outline" className="h-5 px-1.5">{extraPay.count}</Badge></>,
                                minus(extraPayAmount),
                            )}
                        </AccordionTrigger>
                        <AccordionContent className="pb-3">
                            <div className="max-h-[38vh] overflow-y-auto">
                                <DataTable className={COMPACT} columns={extraPayCols} data={extraPay.orders} numeration viewAll />
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                )}
                {manualSalary && manualAmount > 0 && (
                    <AccordionItem value="manual-salary" className="border-0">
                        <AccordionTrigger className={trigger}>
                            {line(
                                <>{t("trips.row.extra_salary")}<Badge variant="outline" className="h-5 px-1.5">{manualSalary.count}</Badge></>,
                                minus(manualAmount),
                            )}
                        </AccordionTrigger>
                        <AccordionContent className="pb-3">
                            <div className="max-h-[38vh] overflow-y-auto">
                                <DataTable className={COMPACT} columns={manualCols} data={manualSalary.rows} numeration viewAll />
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                )}
        </>
    )
}

export function SettleSection({ net, settle, settleRaw, settleBad, settleParsed, carryOut, setSettle, setSettleRaw }: {
    net: number
    settle: number | ""
    settleRaw: string | null
    settleBad: boolean
    settleParsed: ReturnType<typeof parseWholeAmount> | null
    carryOut: number
    setSettle: (v: number | "") => void
    setSettleRaw: (v: string | null) => void
}) {
    const { t } = useTranslation()
    return (
        <section className="rounded-lg border bg-muted/20 p-4 flex flex-col gap-2">
                <label className="flex flex-col gap-1.5 text-sm font-medium">
                    {t("trips.kclose.settle_take")}
                    <input
                        type="text"
                        inputMode="numeric"
                        className={cn("h-10 rounded-md border bg-background px-3 text-sm font-normal tabular-nums", settleBad && "border-destructive")}
                        value={settleRaw === null ? (settle === "" ? "" : money(Number(settle))) : displayAmountDraft(settleRaw, (d) => money(Number(d)))}
                        aria-invalid={settleBad}
                        onBlur={() => { if (settleParsed?.ok) setSettleRaw(null) }}
                        onChange={(e) => {
                            const max = Math.abs(roundMoney(net))
                            const raw = sanitizeAmountDraft(e.target.value)
                            const r = parseWholeAmount(raw)
                            if (!r.ok && r.reason === "empty") { setSettleRaw(""); return setSettle("") }
                            if (r.ok) {
                                const v = Math.min(r.value, max)
                                setSettle(v)
                                setSettleRaw(/[.,]/.test(raw) ? raw : String(v))
                            } else setSettleRaw(raw) // kasr/noto'g'ri: qizil xabar, saqlash bloklanadi
                        }}
                    />
                </label>
                {settleBad && <p className="text-xs text-destructive">{t(settleParsed && !settleParsed.ok && settleParsed.reason === "fraction" ? "validation.amount_whole" : "fin_report.tf.amount_invalid")}</p>}
                <p className="text-xs text-muted-foreground">{t("trips.kclose.settle_hint", { max: money(Math.abs(net)) })}</p>
                {carryOut > 0 && (
                    <Row
                        className="font-medium"
                        label={t("trips.kclose.carry_out_debt")}
                        value={<span className="text-orange-600">{money(carryOut)}</span>}
                    />
                )}
        </section>
    )
}
