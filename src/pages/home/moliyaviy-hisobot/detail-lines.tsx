import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { amountText, num } from "@/pages/home/kontragent/api"
import { format } from "date-fns"
import { Check, ChevronDown, Pencil, X } from "lucide-react"
import { ReactNode, useState } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { OverheadItem } from "./api"
import { Money } from "./index"
import { formatUsdInt, groupDigits, roundMoney } from "@/lib/number-format"
import { displayAmountDraft, parseWholeAmount, sanitizeAmountDraft } from "@/lib/amount-input"

export const USD_RE = /^\d{0,6}(\.\d{0,2})?$/

export const usd = (v: string | number) =>
    formatUsdInt(num(v))

export const Line = ({
    label,
    value,
    strong,
    tone,
    indent,
    sub,
    onClick,
    open,
}: {
    label: ReactNode
    value: number
    strong?: boolean | undefined
    tone?: "head" | "total" | undefined
    indent?: boolean | undefined
    sub?: boolean | undefined
    onClick?: (() => void) | undefined
    open?: boolean | undefined
}) => {
    const Tag = onClick ? "button" : "div"
    return (
        <Tag
            type={onClick ? "button" : undefined}
            onClick={onClick}
            className={cn(
                "flex w-full items-center justify-between gap-4 px-4 border-b last:border-b-0 text-left",
                sub ? "py-1.5 bg-muted/10 text-xs" : "py-2.5",
                tone === "head" && "bg-muted/40",
                tone === "total" && "bg-green-500/10",
                onClick && "hover:bg-muted/30 transition-colors",
            )}
        >
            <span
                className={cn(
                    "flex items-center gap-1.5",
                    !sub && "text-sm",
                    indent && "pl-4 text-muted-foreground",
                    sub && "pl-8 text-muted-foreground",
                    strong && "font-semibold text-foreground",
                )}
            >
                {label}
                {onClick && (
                    <ChevronDown
                        className={cn(
                            "w-3.5 h-3.5 transition-transform",
                            open && "rotate-180",
                        )}
                    />
                )}
            </span>
            <Money value={value} strong={strong} />
        </Tag>
    )
}

export const Items = ({ items }: { items: OverheadItem[] }) => {
    useTranslation()
    if (!items.length) return null
    return (
        <div className="border-b bg-muted/10">
            {items.map((i) => (
                <div
                    key={i.id}
                    className="flex items-center justify-between gap-3 pl-12 pr-4 py-1 text-xs"
                >
                    <span className="min-w-0 truncate text-muted-foreground">
                        {format(new Date(i.date), "dd.MM.yyyy")} · {i.category}
                        {i.comment ? ` · ${i.comment}` : ""}
                    </span>
                    <Money value={-num(i.amount)} />
                </div>
            ))}
        </div>
    )
}

export type Section = "other" | "tax" | "management" | "rent" | "leasing"

export const OfficeGroups = ({ items }: { items: OverheadItem[] }) => {
    const { t } = useTranslation()
    if (!items.length)
        return (
            <p className="pl-12 pr-4 py-1.5 text-xs text-muted-foreground border-b">
                {t("fin_report.no_office")}
            </p>
        )
    const groups = new Map<string, OverheadItem[]>()
    for (const i of items) groups.set(i.category, [...(groups.get(i.category) ?? []), i])
    return (
        <>
            {[...groups.entries()]
                .map(([category, rows]) => ({
                    category,
                    rows,
                    total: rows.reduce((a, i) => a + num(i.amount), 0),
                }))
                .sort((a, b) => b.total - a.total)
                .map((g) => (
                    <Line key={g.category} sub label={g.category} value={-g.total} />
                ))}
        </>
    )
}

export type ManualTaxKey =
    | "tax_profit_manual"
    | "tax_vat_manual"
    | "tax_payroll_manual"
    | "tax_cash_manual"


export const TaxLine = ({
    label,
    total,
    manual,
    editable,
    saving,
    onSave,
    formula,
}: {
    label: string
    total: number
    manual: number
    formula?: boolean | undefined
    editable: boolean
    saving: boolean
    onSave: (v: number) => void
}) => {
    const { t } = useTranslation()
    const [editing, setEditing] = useState(false)
    const [draft, setDraft] = useState("")
    const kassa = total - manual
    const start = () => {
        setDraft(manual ? String(roundMoney(manual)) : "")
        setEditing(true)
    }
    const submit = () => {
        // Kasr jimgina 10 barobar bo'lib saqlanmasin (GARAJ F12 / YANGI-2)
        const r = draft.trim() === "" ? ({ ok: true, value: 0 } as const) : parseWholeAmount(draft)
        if (!r.ok) {
            toast.error(t(r.reason === "fraction" ? "validation.amount_whole" : "fin_report.tf.amount_invalid"))
            return
        }
        onSave(r.value)
        setEditing(false)
    }
    return (
        <div className="flex items-center justify-between gap-3 pl-12 pr-4 py-1.5 text-xs border-b bg-muted/10">
            <span className="flex flex-col text-muted-foreground">
                {label}
                {formula ?
                    <span className="text-[11px]">
                        {t("fin_report.tf.by_formula")}: {amountText(String(kassa))}
                    </span>
                : kassa !== 0 && (
                    <span className="text-[11px]">
                        {t("fin_report.from_kassa")}: {amountText(String(kassa))}
                    </span>
                )}
            </span>
            {editing ?
                <span className="flex h-7 items-center gap-1">
                    <Input
                        autoFocus
                        wrapperClassName="h-7 w-36 sm:w-36"
                        className={cn("h-7 w-36 text-right text-xs", draft.trim() !== "" && !parseWholeAmount(draft).ok && "border-destructive")}
                        type="text"
                        inputMode="decimal"
                        placeholder="0"
                        value={displayAmountDraft(draft, groupDigits)}
                        onChange={(e) => setDraft(sanitizeAmountDraft(e.target.value))}
                        onKeyDown={(e) => {
                            if (e.key === "Enter") submit()
                            if (e.key === "Escape") setEditing(false)
                        }}
                    />
                    <Button aria-label={t("actions.save")}
                        size="icon"
                        className="h-7 w-7"
                        loading={saving}
                        onClick={submit}
                    >
                        <Check className="w-3.5 h-3.5" />
                    </Button>
                    <Button aria-label={t("actions.close")}
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7"
                        onClick={() => setEditing(false)}
                    >
                        <X className="w-3.5 h-3.5" />
                    </Button>
                </span>
            :   <span className="flex items-center gap-1.5">
                    <Money value={-total} />
                    {editable && (
                        <button aria-label={t("actions.edit")}
                            type="button"
                            onClick={start}
                            className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                            <Pencil className="w-3.5 h-3.5" />
                        </button>
                    )}
                </span>
            }
        </div>
    )
}
