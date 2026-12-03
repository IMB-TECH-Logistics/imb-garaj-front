import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { usePatch } from "@/hooks/usePatch"
import { cn } from "@/lib/utils"
import { amountText, num, onApiError } from "@/pages/home/kontragent/api"
import { useQueryClient } from "@tanstack/react-query"
import { ChevronDown, ChevronRight } from "lucide-react"
import { Fragment, useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { subMoney } from "@/lib/money-math"
import { decimalDraftError, parseDecimalDraft, sanitizeDecimalDraft } from "@/lib/decimal-draft"

export const URL = "kontragent/balance-sheet"

export type Money = string | number | null
export type Detail = { id?: number | undefined; label: string; amount: Money; bank?: Money | undefined; naqd?: Money | undefined; other?: Money | undefined }
export type Row = {
    key: string
    label: string
    source: string
    bank: Money
    naqd: Money
    total: Money
    manual: boolean
    note: string
    details: Detail[]
}
export type Totals = { bank: Money; naqd: Money; total: Money }
export type Section = { rows: Row[]; total: Totals }
export type Sheet = {
    date: string
    until: string
    aktiv: Section
    majburiyat: Section
    kapital: Totals & { nominal: Money }
    bank_to_cash: Money
    expected_equity: Money
    difference: Money
}

export const M = ({ v, strong }: { v: Money; strong?: boolean | undefined }) =>
    v === null || v === undefined ? (
        <span className="text-muted-foreground">—</span>
    ) : (
        <span
            className={cn(
                "tabular-nums whitespace-nowrap",
                strong && "font-semibold",
                num(v) < 0 && "text-destructive",
            )}
        >
            {num(v) < 0 ? "-" : ""}
            {amountText(Math.abs(num(v)))}
        </span>
    )

export const ManualCell = ({
    row,
    field,
    date,
    canEdit,
}: {
    row: Row
    field: "bank" | "naqd" | "other"
    date: string
    canEdit: boolean
}) => {
    const { t } = useTranslation()
    const qc = useQueryClient()
    const other = subMoney(subMoney(num(row.total), num(row.bank)), num(row.naqd))
    const initial = field === "other" ? other : num(row[field])
    const [value, setValue] = useState(String(initial || ""))
    useEffect(() => setValue(String(initial || "")), [initial])
    const { mutate } = usePatch({
        onSuccess: () => {
            qc.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith(URL) })
            toast.success(t("balans.saved"))
        },
        onError: onApiError(t("messages.error")),
    })
    if (!canEdit) return <M v={initial} />
    const parsed = value.trim() === "" ? ({ ok: true, value: "0", num: 0 } as const) : parseDecimalDraft(value, 2, { negative: true })
    const save = () => {
        // "1,500" / "1500,5" jimgina boshqa summa bo'lmasin (GARAJ H28): noaniq/noto'g'ri bo'lsa saqlanmaydi
        if (!parsed.ok) {
            const e = decimalDraftError(parsed, 2)
            toast.error(t(e.key, e.vars))
            return
        }
        if (parsed.num === initial) return
        const v = parsed.num === 0 ? 0 : parsed.value
        mutate(URL, {
            date,
            values: {
                [row.key]: {
                    bank: field === "bank" ? v : row.bank || 0,
                    naqd: field === "naqd" ? v : row.naqd || 0,
                    other: field === "other" ? v : 0,
                    note: row.note,
                },
            },
        })
    }
    return (
        <Input
            fullWidth
            wrapperClassName="h-8"
            className={cn("h-8 w-full min-w-0 px-2 text-right text-sm tabular-nums", !parsed.ok && "border-destructive")}
            aria-invalid={!parsed.ok}
            inputMode="decimal"
            value={value}
            placeholder="0"
            onChange={(e) => setValue(sanitizeDecimalDraft(e.target.value, { negative: true }))}
            onBlur={save}
            onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
        />
    )
}

export const SectionTable = ({
    title,
    section,
    date,
    canEdit,
}: {
    title: string
    section: Section
    date: string
    canEdit: boolean
}) => {
    const { t } = useTranslation()
    const [open, setOpen] = useState<Record<string, boolean>>({})
    return (
        <Card>
            <CardContent className="p-0 overflow-x-auto">
                <table className="w-full table-fixed text-sm">
                    <colgroup>
                        <col />
                        <col className="w-[21%]" />
                        <col className="w-[21%]" />
                        <col className="w-[23%]" />
                    </colgroup>
                    <thead>
                        <tr className="border-b bg-muted/40 text-muted-foreground">
                            <th className="text-left font-medium px-3 py-2">{title}</th>
                            <th className="text-right font-medium px-3 py-2">{t("balans.bank")}</th>
                            <th className="text-right font-medium px-3 py-2">{t("balans.naqd")}</th>
                            <th className="text-right font-medium px-3 py-2">{t("balans.jami")}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {section.rows.map((r) => {
                            const has = r.details.length > 0
                            const isOpen = open[r.key]
                            return (
                                <Fragment key={r.key}>
                                    <tr
                                        className={cn("border-b", has && "cursor-pointer hover:bg-muted/30")}
                                        onClick={() => has && setOpen((o) => ({ ...o, [r.key]: !o[r.key] }))}
                                    >
                                        <td className="px-3 py-2">
                                            <div className="flex items-center gap-1.5 min-w-0">
                                                {has ? (
                                                    isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />
                                                ) : (
                                                    <span className="w-[15px]" />
                                                )}
                                                <div className="min-w-0">
                                                    <div className={cn("leading-snug", r.manual && "text-muted-foreground")}>{r.label}</div>
                                                    <div className="text-xs text-muted-foreground truncate" title={r.source}>{r.source}</div>
                                                </div>
                                            </div>
                                        </td>
                                        {r.manual ? (
                                            <>
                                                <td className="px-1.5 py-1.5 text-right" onClick={(e) => e.stopPropagation()}>
                                                    <ManualCell row={r} field="bank" date={date} canEdit={canEdit} />
                                                </td>
                                                <td className="px-1.5 py-1.5 text-right" onClick={(e) => e.stopPropagation()}>
                                                    <ManualCell row={r} field="naqd" date={date} canEdit={canEdit} />
                                                </td>
                                                <td className="px-3 py-2 text-right"><M v={r.total} strong /></td>
                                            </>
                                        ) : (
                                            <>
                                                <td className="px-3 py-2 text-right"><M v={r.bank} /></td>
                                                <td className="px-3 py-2 text-right"><M v={r.naqd} /></td>
                                                <td className="px-3 py-2 text-right"><M v={r.total} strong /></td>
                                            </>
                                        )}
                                    </tr>
                                    {isOpen &&
                                        r.details.map((d, i) => (
                                            <tr key={i} className="border-b bg-muted/20 text-xs">
                                                <td className="py-1.5 pl-9 pr-3 truncate" title={d.label}>{d.label}</td>
                                                <td className="py-2 px-3 text-right">{d.bank !== undefined ? <M v={d.bank} /> : null}</td>
                                                <td className="py-2 px-3 text-right">{d.naqd !== undefined ? <M v={d.naqd} /> : null}</td>
                                                <td className="py-2 px-3 text-right"><M v={d.amount} /></td>
                                            </tr>
                                        ))}
                                </Fragment>
                            )
                        })}
                        <tr className="bg-muted/40 font-semibold">
                            <td className="px-3 py-2">{t("balans.total")}</td>
                            <td className="px-3 py-2 text-right"><M v={section.total.bank} strong /></td>
                            <td className="px-3 py-2 text-right"><M v={section.total.naqd} strong /></td>
                            <td className="px-3 py-2 text-right"><M v={section.total.total} strong /></td>
                        </tr>
                    </tbody>
                </table>
            </CardContent>
        </Card>
    )
}
