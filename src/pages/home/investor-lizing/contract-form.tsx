import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { DatePicker } from "@/components/ui/datepicker"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { MonthPicker } from "@/components/ui/month-picker"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { format } from "date-fns"
import { Paperclip } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { usePatch } from "@/hooks/usePatch"
import { usePost } from "@/hooks/usePost"
import Select from "@/components/ui/select"
import { useKontragents } from "@/pages/home/kontragent/api"
import { AgreedFields, useAgreed } from "./agreed"
import { LEASING, useLeasingOptions } from "./api"
import { cash, contractTotal, Currency, LeaseContract, LeaseVehicle } from "./calc"
import { Field, inputText, money, MoneyInput, useKindLabel } from "./parts"

const key = (v: LeaseVehicle) => `${v.kind}:${v.plate}`
const toDate = (s: string) => {
    const [y = 0, m = 1, d = 1] = s.split("-").map(Number)
    return new Date(y, m - 1, d)
}

type Props = {
    open: boolean
    onOpenChange: (open: boolean) => void
    investor: { id: number; name: string }
    vehicles: LeaseVehicle[]
    busy: Set<string>
    initial?: LeaseContract
    onSaved?: (id: number) => void
}

export const ContractForm = ({ open, onOpenChange, investor, vehicles, busy, initial, onSaved }: Props) => {
    const { t } = useTranslation()
    const kind = useKindLabel()
    const now = format(new Date(), "yyyy-MM")
    const [picked, setPicked] = useState<Set<string>>(new Set((initial?.vehicles ?? []).map(key)))
    const [company, setCompany] = useState(initial?.company ?? "")
    const [number, setNumber] = useState(initial?.number ?? "")
    const [signed, setSigned] = useState(initial?.signed_date ?? format(new Date(), "yyyy-MM-dd"))
    const [total, setTotal] = useState(initial?.total ? inputText(initial.total) : "")
    const [down, setDown] = useState(initial?.down_payment ? inputText(initial.down_payment) : "")
    const [monthly, setMonthly] = useState(initial?.monthly ? inputText(initial.monthly) : "")
    const [currency, setCurrency] = useState<Currency>(initial?.currency ?? "USD")
    const planned = !!initial?.plan.length
    const locked = !!initial && (planned || initial.summary.paid > 0)
    const isUsd = currency === "USD"
    const agreed = useAgreed(initial)
    const [start, setStart] = useState(initial?.start_month ?? now)
    const [months, setMonths] = useState(initial ? String(initial.months) : "")
    const [payDay, setPayDay] = useState(initial ? String(initial.pay_day) : "15")
    const [payer, setPayer] = useState(initial?.payer ? String(initial.payer) : "0")
    const { data: partners = [] } = useKontragents()
    const [comment, setComment] = useState(initial?.comment ?? "")
    const [file, setFile] = useState<File | null>(null)
    const fileName = file?.name ?? (initial?.file_name || null)
    const options = useLeasingOptions({
        onSuccess: (data) => {
            onOpenChange(false)
            onSaved?.((data as { id: number }).id)
        },
    })
    const { mutate: post, isPending: posting } = usePost(options)
    const { mutate: patch, isPending: patching } = usePatch(options)

    const list = [...vehicles, ...(initial?.vehicles ?? []).filter((v) => !vehicles.some((x) => key(x) === key(v)))]
    const n = Number(months) || 0
    const calc = contractTotal({ total: money(total), down_payment: money(down), monthly: money(monthly), months: n })
    const mismatch = money(total) > 0 && money(monthly) > 0 && n > 0 && Math.abs(money(down) + money(monthly) * n - money(total)) >= 1
    const valid = picked.size > 0 && !!number.trim() && money(monthly) > 0 && n > 0 && Number(payDay) >= 1 && Number(payDay) <= 31

    const submit = () => {
        const body: Record<string, unknown> = {
            kontragent: investor.id,
            company: company.trim(),
            number: number.trim(),
            signed_date: signed,
            ...(planned ?
                {}
            :   {
                    currency,
                    total: String(money(total)),
                    down_payment: String(money(down)),
                    monthly: String(money(monthly)),
                    start_month: start,
                    months: n,
                    pay_day: Number(payDay),
                }),
            ...agreed.body,
            payer: Number(payer) || null,
            comment: comment.trim(),
            vehicles: list.filter((v) => picked.has(key(v))),
        }
        let payload: unknown = body
        if (file) {
            const form = new FormData()
            Object.entries(body).forEach(([k, v]) => form.append(k, v === null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v)))
            form.append("file", file)
            payload = form
        }
        if (initial) patch(`${LEASING}/${initial.id}`, payload)
        else post(LEASING, payload)
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>
                        {initial ? t("leasing.edit", { defaultValue: "Shartnomani tahrirlash" }) : t("leasing.add", { defaultValue: "Lizing shartnomasi qo'shish" })}
                        <span className="ml-2 font-normal text-muted-foreground">· {investor.name}</span>
                    </DialogTitle>
                </DialogHeader>

                <div className="flex flex-col gap-5">
                    <section className="flex flex-col gap-2">
                        <div className="flex items-baseline justify-between">
                            <h3 className="text-sm font-semibold">
                                1. {t("leasing.pick_vehicles", { defaultValue: "Mashinani tanlang" })}
                            </h3>
                            <span className="text-xs text-muted-foreground">
                                {t("leasing.picked", { defaultValue: "Tanlandi: {{n}}", n: picked.size })}
                            </span>
                        </div>
                        {list.length === 0 ?
                            <p className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
                                {t("leasing.no_vehicles", { defaultValue: "Bu investorning ro'yxatda mashinasi yo'q" })}
                            </p>
                        :   <div className="grid max-h-56 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
                                {list.map((v) => {
                                    const k = key(v)
                                    const taken = busy.has(k) && !(initial?.vehicles ?? []).some((x) => key(x) === k)
                                    const on = picked.has(k)
                                    return (
                                        <label
                                            key={k}
                                            className={cn(
                                                "flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2 text-sm transition-colors",
                                                on && "border-primary bg-primary/5",
                                                taken && "cursor-not-allowed opacity-50",
                                            )}
                                        >
                                            <Checkbox
                                                checked={on}
                                                disabled={taken}
                                                onCheckedChange={(c) => {
                                                    const next = new Set(picked)
                                                    if (c) next.add(k)
                                                    else next.delete(k)
                                                    setPicked(next)
                                                }}
                                            />
                                            <span className="font-medium">{v.plate}</span>
                                            <span className="truncate text-muted-foreground">
                                                {kind(v.kind)}
                                                {v.model ? ` · ${v.model}` : ""}
                                            </span>
                                            {taken && <span className="ml-auto text-xs text-muted-foreground">{t("leasing.in_other", { defaultValue: "boshqa shartnomada" })}</span>}
                                        </label>
                                    )
                                })}
                            </div>
                        }
                    </section>

                    <section className="flex flex-col gap-3">
                        <h3 className="text-sm font-semibold">2. {t("leasing.contract", { defaultValue: "Shartnoma" })}</h3>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <Field label={t("leasing.number", { defaultValue: "Shartnoma raqami" })}>
                                <Input fullWidth value={number} onChange={(e) => setNumber(e.target.value)} placeholder="L-2026/001" />
                            </Field>
                            <Field label={t("leasing.company", { defaultValue: "Lizing kompaniyasi" })}>
                                <Input fullWidth value={company} onChange={(e) => setCompany(e.target.value)} />
                            </Field>
                            <Field label={t("leasing.signed", { defaultValue: "Shartnoma sanasi" })}>
                                <DatePicker fullWidth date={signed ? toDate(signed) : undefined} setDate={(d: Date | undefined) => d && setSigned(format(d, "yyyy-MM-dd"))} />
                            </Field>
                        </div>
                    </section>

                    <section className="flex flex-col gap-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-sm font-semibold">3. {t("leasing.money_paper", { defaultValue: "Shartnomadagi summa va muddat" })}</h3>
                            <div className="flex rounded-md border p-0.5" role="group" aria-label={t("leasing.currency", { defaultValue: "Valyuta" })}>
                                {(["USD", "UZS"] as const).map((cur) => (
                                    <button
                                        key={cur}
                                        type="button"
                                        disabled={locked}
                                        aria-pressed={currency === cur}
                                        onClick={() => setCurrency(cur)}
                                        className={cn(
                                            "rounded px-3 py-1 text-sm text-muted-foreground disabled:cursor-not-allowed",
                                            currency === cur && "bg-primary text-primary-foreground",
                                        )}
                                    >
                                        {cur === "USD" ? t("leasing.usd", { defaultValue: "Dollar" }) : t("leasing.uzs", { defaultValue: "So'm" })}
                                    </button>
                                ))}
                            </div>
                        </div>
                        {planned && initial && (
                            <p className="rounded-md bg-muted/50 px-3 py-2 text-sm text-muted-foreground">
                                {t("leasing.plan_locked", {
                                    defaultValue: "To'lovlar har oy har xil: {{n}} ta to'lov, jami {{sum}}. Ular tayyor jadvaldan olingan.",
                                    n: initial.plan.length,
                                    sum: cash(initial.total, currency),
                                })}
                            </p>
                        )}
                        <div className={cn("grid grid-cols-1 gap-3 sm:grid-cols-3", planned && "hidden")}>
                            <Field label={t("leasing.total_short", { defaultValue: "Umumiy summa" })} hint={t("leasing.total_hint", { defaultValue: "Bo'sh qolsa: boshlang'ich + oylik × oylar" })}>
                                <MoneyInput decimal={isUsd} value={total} onChange={setTotal} />
                            </Field>
                            <Field label={t("leasing.down", { defaultValue: "Boshlang'ich to'lov" })}>
                                <MoneyInput decimal={isUsd} value={down} onChange={setDown} />
                            </Field>
                            <Field label={t("leasing.monthly", { defaultValue: "Oylik to'lov" })}>
                                <MoneyInput decimal={isUsd} value={monthly} onChange={setMonthly} />
                            </Field>
                            <Field label={t("leasing.start", { defaultValue: "Birinchi oylik to'lov oyi" })}>
                                <MonthPicker selectedMonth={toDate(start)} onMonthSelect={(d) => setStart(format(d, "yyyy-MM"))} />
                            </Field>
                            <Field label={t("leasing.months", { defaultValue: "Muddati (oy)" })}>
                                <Input fullWidth inputMode="numeric" value={months} onChange={(e) => setMonths(e.target.value.replace(/\D/g, "").slice(0, 3))} placeholder="24" />
                            </Field>
                            <Field label={t("leasing.pay_day", { defaultValue: "To'lov kuni (har oyning)" })}>
                                <Input fullWidth inputMode="numeric" value={payDay} onChange={(e) => setPayDay(e.target.value.replace(/\D/g, "").slice(0, 2))} />
                            </Field>
                        </div>
                        <div className={cn("rounded-md px-3 py-2 text-sm", planned && "hidden", mismatch ? "bg-amber-500/10 text-amber-800" : "bg-muted/50 text-muted-foreground")}>
                            {t("leasing.calc_sum", { defaultValue: "Jami to'lanadigan: {{sum}}", sum: isUsd ? cash(calc, currency) : `${cash(calc, currency)} so'm` })}
                            {mismatch &&
                                ` · ${t("leasing.mismatch", {
                                    defaultValue: "Diqqat: boshlang'ich + oylik × {{n}} = {{calc}}, umumiy summadan farq qiladi. Oxirgi oy to'lovi farq bilan to'g'rilanadi.",
                                    n,
                                    calc: cash(money(down) + money(monthly) * n, currency),
                                })}`}
                        </div>
                    </section>

                    <section className="flex flex-col gap-3">
                        <h3 className="text-sm font-semibold">4. {t("leasing.agreed_title", { defaultValue: "Investor haqiqatda to'laydi" })}</h3>
                        <AgreedFields state={agreed} currency={currency} />
                        <Field
                            label={t("leasing.payer", { defaultValue: "Lizingga pulni kim o'tkazadi" })}
                            hint={payer !== "0" ? t("leasing.payer_hint", { defaultValue: "Kelishilgan summa to'lov kuni kelganda o'zi «To'langan» bo'ladi va shu kontragent hisobiga yoziladi." }) : undefined}
                        >
                            <Select
                                className="w-full sm:w-80"
                                value={payer}
                                setValue={setPayer}
                                label={t("leasing.payer_self", { defaultValue: "Investorning o'zi" })}
                                options={[
                                    { value: "0", label: t("leasing.payer_self", { defaultValue: "Investorning o'zi" }) },
                                    ...partners.filter((k) => k.type !== "investor").map((k) => ({ value: String(k.id), label: k.name })),
                                ]}
                            />
                        </Field>
                    </section>

                    <section className="flex flex-col gap-3">
                        <h3 className="text-sm font-semibold">5. {t("leasing.extra", { defaultValue: "Qo'shimcha" })}</h3>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <Field label={t("leasing.file", { defaultValue: "Shartnoma fayli" })}>
                                <label className="flex h-10 cursor-pointer items-center gap-2 rounded-md border border-dashed px-3 text-sm text-muted-foreground hover:bg-muted/50">
                                    <Paperclip className="h-4 w-4" />
                                    <span className="truncate">{fileName ?? t("leasing.file_pick", { defaultValue: "PDF yoki rasm tanlang" })}</span>
                                    <input type="file" accept=".pdf,image/*,.doc,.docx,.xls,.xlsx" className="hidden" onChange={(e) => e.target.files?.[0] && setFile(e.target.files[0])} />
                                </label>
                            </Field>
                            <Field label={t("leasing.comment", { defaultValue: "Izoh" })}>
                                <Textarea rows={1} value={comment} onChange={(e) => setComment(e.target.value)} />
                            </Field>
                        </div>
                    </section>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        {t("actions.cancel")}
                    </Button>
                    <Button disabled={!valid} loading={posting || patching} onClick={submit}>
                        {t("actions.save")}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
