import { moneyPayload } from "@/lib/money-payload"
import { useState } from "react"
import PaymentMethodToggle, { type PaymentMethod, useBankEnabled } from "@/components/custom/payment-method"
import { FormCombobox } from "@/components/form/combobox"
import { FormDatePicker } from "@/components/form/date-picker"
import { FormNumberInput } from "@/components/form/number-input"
import FormTextarea from "@/components/form/textarea"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { SETTINGS_PETROL_STATIONS } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { cn } from "@/lib/utils"
import { usePost } from "@/hooks/usePost"
import { Info } from "lucide-react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { reqMsg, requiredValue, formSchema } from "@/lib/required-schema"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { EntryDir, kontragentUrl, onApiError, som, useRefreshFinance } from "./api"
import { CONTRAGENT_TX, CONTRAGENT_CASH, MAX_AMOUNT, today } from "./forms-consts"

export type DealKind = "cash" | "goods" | "service" | "trip" | "fuel"
const kindsOf = (dir: EntryDir): DealKind[] => (dir === "in" ? ["cash", "fuel", "goods", "service", "trip"] : ["cash", "goods", "service", "trip"])

type Station = { id: number; name: string; is_cash?: boolean }

export const ContragentTxForm = ({ contragentId, dir, max }: { contragentId: number; dir: EntryDir; max?: number | undefined }) => {
    const { t } = useTranslation()
    const { closeModal } = useModal(CONTRAGENT_TX)
    const refresh = useRefreshFinance()
    const [kind, setKind] = useState<DealKind>("cash")
    const isCash = kind === "cash"
    const isFuel = kind === "fuel"
    const { data: stations } = useGet<Station[] | { results: Station[] }>(SETTINGS_PETROL_STATIONS, { enabled: isFuel })
    const stationList = (Array.isArray(stations) ? stations : (stations?.results ?? [])).filter((s) => !s.is_cash)
    const limit = isCash && dir === "out" ? max : undefined
    const form = useForm<{ date: string; amount: number | ""; comment: string; station: number | "" }>({
        defaultValues: { date: today(), amount: "", comment: "", station: "" },
        resolver: zodResolver(
            formSchema({
                date: requiredValue(reqMsg.date(t)),
                // Qarzdan ko'p ham to'lash mumkin — ortig'i kontragentning bizdan qarzi bo'ladi (prod 5a99ea67)
                amount: requiredValue(reqMsg.number(t, t("contragent.fields.amount")), (v) => (Number(v) <= 0 ? t("investors.errors.gt_zero") : true)),
                ...(isFuel ? { station: requiredValue(t("contragent.settle.pick_station", { defaultValue: "Zapravkani tanlang" })) } : {}),
            }),
        ),
    })
    const bankEnabled = useBankEnabled()
    const [via, setVia] = useState<PaymentMethod>("kassa")
    const { mutate, isPending } = usePost({
        onSuccess: () => {
            toast.success(t(!isCash ? "messages.success_add" : dir === "in" ? "fin.kv2.cash_in_done" : "fin.kv2.cash_out_done"))
            form.reset()
            closeModal()
            refresh()
        },
        onError: onApiError(t("messages.error")),
    })

    return (
        <form
            className="flex flex-col gap-3"
            onSubmit={form.handleSubmit((v) => {
                const base = { dir, amount: moneyPayload(v.amount), date: v.date, comment: v.comment.trim() }
                if (isCash) mutate(kontragentUrl(contragentId, "cash"), { ...base, ...(bankEnabled ? { via } : {}) })
                else if (isFuel) mutate(kontragentUrl(contragentId, "fuel"), { station: v.station, amount: base.amount, date: base.date, comment: base.comment })
                else mutate(kontragentUrl(contragentId, "ledger"), { ...base, kind })
            })}
        >
            <fieldset className="flex flex-col gap-1.5">
                <span className="flex items-center gap-1.5 text-sm font-medium">
                    {t("contragent.fields.kind")}
                    <TooltipProvider delayDuration={100}>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <button aria-label={t("actions.info")} type="button" tabIndex={-1} className="text-muted-foreground hover:text-foreground">
                                    <Info className="w-4 h-4" />
                                </button>
                            </TooltipTrigger>
                            <TooltipContent side="bottom" align="start" className="max-w-72 font-normal">
                                {isFuel ? t("contragent.settle.fuel_hint", { defaultValue: "Kontragent zapravkaga o'zi to'lagan pul. Kassaga tushmaydi: zapravkaga qarzimiz kamayadi, summa kontragent hisobiga yoziladi." }) : t(isCash ? (dir === "in" ? "contragent.cash.in_hint" : "contragent.cash.out_hint") : dir === "in" ? "contragent.tx.in_hint" : "contragent.tx.out_hint")}
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                </span>
                <div className={cn("grid grid-cols-2 gap-2", dir === "in" ? "sm:grid-cols-5" : "sm:grid-cols-4")}>
                    {kindsOf(dir).map((k) => (
                        <button
                            key={k}
                            type="button"
                            onClick={() => setKind(k)}
                            className={cn(
                                "flex h-10 items-center justify-center rounded-md border border-input text-sm shadow-sm transition-colors",
                                kind === k ? "border-primary bg-primary/10 text-primary font-medium" : "bg-background hover:bg-muted",
                            )}
                        >
                            {t(`contragent.kind.${k}`)}
                        </button>
                    ))}
                </div>
            </fieldset>
            {isFuel && (
                <FormCombobox
                    required
                    control={form.control}
                    name="station"
                    label={t("contragent.settle.station", { defaultValue: "Zapravka" })}
                    options={stationList}
                    valueKey="id"
                    labelKey="name"
                />
            )}
            {isCash && bankEnabled && <PaymentMethodToggle value={via} onChange={setVia} />}
            {limit !== undefined && (
                <div className="rounded-lg border bg-muted/30 px-3 py-2 flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">{t("investors.list.loan_left")}</span>
                    <span className="font-semibold tabular-nums">{som(limit)}</span>
                </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FormDatePicker required fullWidth control={form.control} name="date" label={t("contragent.fields.date")} />
                <FormNumberInput
                    required
                    control={form.control}
                    name="amount"
                    label={t("contragent.fields.amount")}
                    thousandSeparator=" "
                    decimalScale={0}
                    allowNegative={false}
                    isAllowed={({ floatValue }) => floatValue === undefined || floatValue <= MAX_AMOUNT}
                />
            </div>
            <FormTextarea name="comment" label={t("contragent.fields.comment")} methods={form} rows={3} />
            <div className="flex justify-end">
                <Button className="min-w-32" type="submit" loading={isPending}>{t("actions.save")}</Button>
            </div>
        </form>
    )
}

export const CashForm = ({
    contragentId,
    dir,
    max,
    modalKey = CONTRAGENT_CASH,
}: {
    contragentId: number
    dir: EntryDir
    max?: number | undefined
    modalKey?: string | undefined
}) => {
    const { t } = useTranslation()
    const { closeModal } = useModal(modalKey)
    const refresh = useRefreshFinance()
    const form = useForm<{ date: string; amount: number | ""; comment: string }>({
        defaultValues: { date: today(), amount: dir === "out" && max ? max : "", comment: "" },
        resolver: zodResolver(
            formSchema({
                date: requiredValue(reqMsg.date(t)),
                amount: requiredValue(reqMsg.number(t, t("contragent.fields.amount")), (v) => Number(v) > 0 || t("investors.errors.gt_zero")),
            }),
        ),
    })
    const bankEnabled = useBankEnabled()
    const [via, setVia] = useState<PaymentMethod>("kassa")
    const { mutate, isPending } = usePost({
        onSuccess: () => {
            toast.success(t(dir === "in" ? "fin.kv2.cash_in_done" : "fin.kv2.cash_out_done"))
            form.reset()
            closeModal()
            refresh()
        },
        onError: onApiError(t("messages.error")),
    })

    return (
        <form
            className="flex flex-col gap-3"
            onSubmit={form.handleSubmit((v) =>
                mutate(kontragentUrl(contragentId, "cash"), {
                    dir,
                    amount: moneyPayload(v.amount),
                    date: v.date,
                    comment: v.comment.trim(),
                    ...(bankEnabled ? { via } : {}),
                }),
            )}
        >
            {bankEnabled && <PaymentMethodToggle value={via} onChange={setVia} />}
            <p className="text-sm text-muted-foreground">{t(dir === "in" ? "contragent.cash.in_hint" : "contragent.cash.out_hint")}</p>
            {max !== undefined && (
                <div className="rounded-lg border bg-muted/30 px-3 py-2 flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">{t("investors.list.loan_left")}</span>
                    <span className="font-semibold tabular-nums">{som(max)}</span>
                </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FormDatePicker required fullWidth control={form.control} name="date" label={t("contragent.fields.date")} />
                <FormNumberInput
                    required
                    control={form.control}
                    name="amount"
                    label={t("contragent.fields.amount")}
                    thousandSeparator=" "
                    decimalScale={0}
                    allowNegative={false}
                    isAllowed={({ floatValue }) => floatValue === undefined || floatValue <= MAX_AMOUNT}
                />
            </div>
            <FormTextarea name="comment" label={t("contragent.fields.comment")} methods={form} rows={3} />
            <div className="flex justify-end">
                <Button className="min-w-32" type="submit" loading={isPending}>{t("actions.save")}</Button>
            </div>
        </form>
    )
}
