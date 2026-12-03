import { decimalDraftError, feeUsdDirty, feeUsdValue, sanitizeDecimalDraft } from "@/lib/decimal-draft"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { useHasAction } from "@/constants/useUser"
import { cn } from "@/lib/utils"
import { amountText, num } from "@/pages/home/kontragent/api"
import { RotateCcw } from "lucide-react"
import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { MonthlyReport, OverheadItem, OverheadKey, reportUrl } from "./api"
import { groupDigits, roundMoney } from "@/lib/number-format"
import { displayAmountDraft, sanitizeAmountDraft } from "@/lib/amount-input"
import { Field, RATES, AMOUNTS, validRate, validAmount, amountError, amountValue } from "./tax-fields"
import { InfoTip, Section, useSave } from "./tax-card-parts"
import { TaxCalcView } from "./tax-calc-view"

export { InfoTip } from "./tax-card-parts"

export const TaxToggle = ({ report: r }: { report: MonthlyReport }) => {
    const { t } = useTranslation()
    const editable = useHasAction("fin_report_control") && r.status === "draft"
    const { mutate, isPending } = useSave()
    return (
        <Section
            title={t("fin_report.tf.title")}
            note={t("fin_report.tf.off")}
            right={
                <Switch
                    checked={!!r.tax_params?.enabled}
                    disabled={!editable || isPending}
                    onCheckedChange={(v) => mutate(reportUrl(r.id), { tax_params: { enabled: v } })}
                />
            }
        >
            {null}
        </Section>
    )
}

export const TaxReport = ({
    report: r,
    overhead = [],
    part,
}: {
    report: MonthlyReport
    overhead?: OverheadItem[] | undefined
    part: "inputs" | "calc"
}) => {
    const { t } = useTranslation()
    const editable = useHasAction("fin_report_control") && r.status === "draft"
    const p = r.tax_params
    const c = r.tax_calc ?? {}
    const { mutate, isPending } = useSave()
    const [open, setOpen] = useState<string | null>(null)
    const toggle = (k: string) => () => setOpen(open === k ? null : k)
    const byLine = (k: OverheadKey) => overhead.filter((i) => i.line === k)

    const initial = () =>
        Object.fromEntries(
            [...AMOUNTS, ...RATES].map((k) => [
                k,
                k === "bank_income" && c.bank_income_auto ?
                    ""
                : AMOUNTS.includes(k) ? String(roundMoney(num(p?.[k] ?? "0")))
                :   String(roundMoney(num(p?.[k] ?? "0"), 2)),
            ]),
        ) as Record<Field, string>
    const [draft, setDraft] = useState<Record<Field, string>>(initial)
    const [feeUsd, setFeeUsd] = useState(String(num(r.management_fee_usd)))
    useEffect(() => {
        setDraft(initial())
        setFeeUsd(String(num(r.management_fee_usd)))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- qoralama faqat hisobot updated o'zgarganda serverdan qayta to'ldiriladi; initial/r maydonlari qo'shilsa har renderda foydalanuvchi kiritganini o'chiradi
    }, [r.updated])

    const base = initial()
    const dirty = (Object.keys(draft) as Field[]).filter((k) => draft[k] !== base[k])
    const feeDirty = feeUsdDirty(feeUsd, r.management_fee_usd)
    const onSave = () => {
        if (dirty.some((k) => RATES.includes(k) && !validRate(draft[k]))) {
            toast.error(t("fin_report.tf.rate_invalid"))
            return
        }
        const badAmount = dirty.find((k) => AMOUNTS.includes(k) && !validAmount(k, draft[k]))
        if (badAmount) {
            toast.error(t(amountError(badAmount, draft[badAmount]) ?? "fin_report.tf.amount_invalid"))
            return
        }
        if (dirty.length)
            mutate(reportUrl(r.id), {
                tax_params: Object.fromEntries(
                    dirty.map((k) => [
                        k,
                        k === "bank_income" && draft[k].trim() === "" ? null
                        : AMOUNTS.includes(k) ? amountValue(k, draft[k])
                        : num(draft[k]),
                    ]),
                ),
            })
        if (feeDirty) {
            const fee = feeUsdValue(feeUsd)
            if (!fee.ok) {
                const e = decimalDraftError(fee, 2)
                toast.error(t(e.key, e.vars))
                return
            }
            mutate(reportUrl(r.id), { management_fee_usd: fee.num })
        }
    }

    const input = (k: Field, rate: boolean) => (
        <label key={k} className="flex items-center justify-between gap-3 px-4 py-1.5 text-xs border-b">
            <span className="flex items-center gap-1.5 text-muted-foreground">
                {t(`fin_report.tf.in.${k}`)}
                <InfoTip
                    text={t(`fin_report.tf.i.in_${k}`, {
                        amount: amountText(c.bank_income_suggested ?? "0"),
                        markup: num(p.bank_markup),
                    })}
                />
            </span>
            <span className="flex items-center gap-1">
                <Input
                    disabled={!editable}
                    wrapperClassName={rate ? "h-7 w-16 sm:w-16" : "h-7 w-36 sm:w-36"}
                    className={cn(
                        "h-7 text-right text-xs",
                        rate ? "w-16" : "w-36",
                        ((rate && !validRate(draft[k])) || (!rate && !validAmount(k, draft[k]))) && "border-destructive",
                    )}
                    type="text"
                    inputMode="decimal"
                    placeholder={
                        k === "bank_income" ? amountText(c.bank_income_suggested ?? "0") : "0"
                    }
                    value={rate ? draft[k] : displayAmountDraft(draft[k], groupDigits)}
                    onChange={(e) => {
                        const v =
                            rate ?
                                e.target.value.replace(",", ".").replace(/[^\d.]/g, "").slice(0, 5)
                            :   sanitizeAmountDraft(e.target.value)
                        if (rate && (v.match(/\./g) ?? []).length > 1) return
                        setDraft({ ...draft, [k]: v })
                    }}
                    onKeyDown={(e) => e.key === "Enter" && onSave()}
                />
                {rate && <span className="w-3 text-muted-foreground">%</span>}
            </span>
        </label>
    )

    const inputs = (
            <Section
                title={t("fin_report.tf.inputs")}
                note={t("fin_report.tf.inputs_note")}
                right={
                    <Switch
                        checked
                        disabled={!editable || isPending}
                        onCheckedChange={(v) => mutate(reportUrl(r.id), { tax_params: { enabled: v } })}
                    />
                }
            >
                {AMOUNTS.map((k) => input(k, false))}
                {RATES.map((k) => input(k, true))}
                <label className="flex items-center justify-between gap-3 px-4 py-1.5 text-xs border-b">
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                        {t("fin_report.tf.in.management_fee_usd", { fleet: r.fleet })}
                        <InfoTip text={t("fin_report.tf.i.in_management_fee_usd")} />
                    </span>
                    <span className="flex items-center gap-1">
                        $
                        <Input
                            disabled={!editable}
                            wrapperClassName="h-7 w-20 sm:w-20"
                            className={cn(
                                "h-7 w-20 text-right text-xs",
                                feeUsd.trim() !== "" && !feeUsdValue(feeUsd).ok && "border-destructive",
                            )}
                            type="text"
                            inputMode="decimal"
                            value={feeUsd}
                            onChange={(e) => setFeeUsd(sanitizeDecimalDraft(e.target.value))}
                            onKeyDown={(e) => e.key === "Enter" && onSave()}
                        />
                    </span>
                </label>
                {editable && (
                    <div className="flex justify-end gap-2 px-4 py-2">
                        {!c.bank_income_auto && (
                            <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 text-xs"
                                onClick={() => mutate(reportUrl(r.id), { tax_params: { bank_income: null } })}
                            >
                                <RotateCcw className="w-3.5 h-3.5" />
                                {t("fin_report.tf.bank_reset")}
                            </Button>
                        )}
                        <Button
                            size="sm"
                            className="h-7 text-xs"
                            disabled={!dirty.length && !feeDirty}
                            loading={isPending}
                            onClick={onSave}
                        >
                            {t("actions.save")}
                        </Button>
                    </div>
                )}
            </Section>
    )
    if (part === "inputs") return inputs

    return (
        <TaxCalcView report={r} open={open} toggle={toggle} byLine={byLine} />
    )
}
