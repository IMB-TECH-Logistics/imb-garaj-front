import { Button } from "@/components/ui/button"
import { DatePicker } from "@/components/ui/datepicker"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import Select from "@/components/ui/select"
import { usePost } from "@/hooks/usePost"
import { LEASING, useContracts, useRate } from "@/pages/home/investor-lizing/api"
import { cash } from "@/pages/home/investor-lizing/calc"
import { Field, inputText, money, MoneyInput } from "@/pages/home/investor-lizing/parts"
import { onApiError } from "@/pages/home/kontragent/api"
import { useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"
import { ReactNode, useState } from "react"
import { useTranslation } from "react-i18next"
import { INVESTOR_LEDGER } from "./api"

const GENERAL = "general"
const BOOKS_START = "2026-11-01"

type Investor = { id: number; name: string }

export const useLedgerOptions = (onSuccess?: () => void) => {
    const { t } = useTranslation()
    const qc = useQueryClient()
    return {
        ...(onSuccess ? { onSuccess } : {}),
        onSettled: () => qc.invalidateQueries({ predicate: (q) => /^(kontragent|checkout)/.test(String(q.queryKey[0])) }),
        onError: onApiError(t("messages.error")),
    }
}

const Shell = ({ title, name, children, footer, onClose }: { title: string; name: string; children: ReactNode; footer: ReactNode; onClose: () => void }) => (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="max-w-md">
            <DialogHeader>
                <DialogTitle>
                    {title}
                    <span className="ml-2 font-normal text-muted-foreground">· {name}</span>
                </DialogTitle>
            </DialogHeader>
            <div className="flex flex-col gap-3">{children}</div>
            <DialogFooter>{footer}</DialogFooter>
        </DialogContent>
    </Dialog>
)

export const CashDialog = ({ investor, dir, onClose }: { investor: Investor; dir: "in" | "out"; onClose: () => void }) => {
    const { t } = useTranslation()
    const [date, setDate] = useState(new Date())
    const [amount, setAmount] = useState("")
    const [comment, setComment] = useState("")
    const { mutate, isPending } = usePost(useLedgerOptions(onClose))
    const day = format(date, "yyyy-MM-dd")
    const old = day < BOOKS_START
    const { contracts } = useContracts()
    const leases = dir === "in" && !old ? contracts.filter((c) => c.kontragent === investor.id && !c.closed) : []
    const [target, setTarget] = useState(GENERAL)
    const lease = leases.find((c) => String(c.id) === target)
    const isUsd = lease?.currency === "USD"
    const [typed, setTyped] = useState<string | null>(null)
    const bank = useRate(day, isUsd)
    const rate = typed ?? (bank.rate ? inputText(bank.rate) : "")
    const inUsd = isUsd && money(rate) > 0 ? money(amount) / money(rate) : 0
    const base = { amount: String(money(amount)), date: day, comment: comment.trim() }
    const save = () =>
        lease ? mutate(`${LEASING}/${lease.id}/cash`, { ...base, ...(isUsd ? { rate: String(money(rate)) } : {}) })
        : mutate(old ? `${INVESTOR_LEDGER}/${investor.id}/entries` : `kontragent/${investor.id}/cash`, { ...base, dir })
    return (
        <Shell
            title={dir === "out" ? t("investor_ledger.give", { defaultValue: "Chiqim: investorga berildi" }) : t("investor_ledger.take", { defaultValue: "Kirim: investordan olindi" })}
            name={investor.name}
            onClose={onClose}
            footer={
                <>
                    <Button variant="outline" onClick={onClose}>
                        {t("actions.cancel")}
                    </Button>
                    <Button
                        loading={isPending}
                        disabled={money(amount) <= 0 || (isUsd && money(rate) <= 0)}
                        onClick={save}
                    >
                        {t("actions.save")}
                    </Button>
                </>
            }
        >
            <Field label={t("investor_ledger.sum_uzs", { defaultValue: "Summa (so'm)" })}>
                <MoneyInput autoFocus value={amount} onChange={setAmount} />
            </Field>
            <Field label={t("office_fund.date", { defaultValue: "Sana" })}>
                <DatePicker fullWidth date={date} setDate={(d: Date | undefined) => {
                        if (!d) return
                        setDate(d)
                        setTyped(null)
                    }}
                />
            </Field>
            {leases.length > 0 && (
                <Field label={t("investor_ledger.purpose", { defaultValue: "Nima uchun" })}>
                    <Select
                        label=""
                        className="border border-input"
                        ariaLabel={t("investor_ledger.purpose", { defaultValue: "Nima uchun" })}
                        value={target}
                        setValue={setTarget}
                        options={[
                            { value: GENERAL, label: t("investor_ledger.general", { defaultValue: "Umumiy (lizingga emas)" }) },
                            ...leases.map((c) => ({
                                value: String(c.id),
                                label: t("investor_ledger.for_lease", { defaultValue: "Lizing: {{car}}", car: c.vehicles.map((v) => v.plate).join(", ") }),
                            })),
                        ]}
                    />
                </Field>
            )}
            {lease && isUsd && (
                <Field
                    label={t("leasing.rate", { defaultValue: "Kurs (1 dollar necha so'm)" })}
                    hint={bank.failed ? t("leasing.rate_failed", { defaultValue: "Markaziy bank kursi olinmadi, qo'lda kiriting" }) : undefined}
                >
                    <MoneyInput decimal value={rate} onChange={setTyped} />
                </Field>
            )}
            {lease && (
                <p className="rounded-md bg-muted/50 px-3 py-2 text-sm">
                    {inUsd > 0 && <b className="mr-2 tabular-nums">{cash(inUsd, "USD")}</b>}
                    {lease.summary.next &&
                        t("investor_ledger.lease_next", {
                            defaultValue: "{{date}} to'lovidan qoldiq: {{sum}}",
                            date: lease.summary.next.due_date.split("-").reverse().join("."),
                            sum: cash(lease.summary.next.amount, lease.currency),
                        })}
                </p>
            )}
            <Field label={t("office_fund.comment", { defaultValue: "Izoh" })}>
                <Input fullWidth value={comment} onChange={(e) => setComment(e.target.value)} />
            </Field>
            <p className="text-xs text-muted-foreground">
                {old ?
                    dir === "out" ?
                        t("investor_ledger.old_out", { defaultValue: "Noyabrdan oldingi sana: kassaga tegmaydi, investorning balansi shu summaga kamayadi." })
                    :   t("investor_ledger.old_in", { defaultValue: "Noyabrdan oldingi sana: kassaga tegmaydi, investorning balansi shu summaga ko'payadi." })
                : lease ?
                    t("investor_ledger.lease_hint", { defaultValue: "Pul kassaga kiradi va shu mashinaning lizing qoldig'idan ayiriladi." })
                : dir === "out" ?
                    t("investor_ledger.give_hint", { defaultValue: "Pul kassadan chiqadi va investorning balansi shu summaga kamayadi." })
                :   t("investor_ledger.take_hint", { defaultValue: "Pul kassaga kiradi va investorning balansi shu summaga ko'payadi." })}
            </p>
        </Shell>
    )
}
