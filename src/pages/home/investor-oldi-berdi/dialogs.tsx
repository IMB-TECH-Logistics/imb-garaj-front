import { Button } from "@/components/ui/button"
import { DatePicker } from "@/components/ui/datepicker"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { usePost } from "@/hooks/usePost"
import { Field, money, MoneyInput } from "@/pages/home/investor-lizing/parts"
import { onApiError } from "@/pages/home/kontragent/api"
import { useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"
import { ReactNode, useState } from "react"
import { useTranslation } from "react-i18next"
import { INVESTOR_LEDGER } from "./api"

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
                        disabled={money(amount) <= 0}
                        onClick={() => mutate(old ? `${INVESTOR_LEDGER}/${investor.id}/entries` : `kontragent/${investor.id}/cash`, { dir, amount: String(money(amount)), date: day, comment: comment.trim() })}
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
                <DatePicker fullWidth date={date} setDate={(d: Date | undefined) => d && setDate(d)} />
            </Field>
            <Field label={t("office_fund.comment", { defaultValue: "Izoh" })}>
                <Input fullWidth value={comment} onChange={(e) => setComment(e.target.value)} />
            </Field>
            <p className="text-xs text-muted-foreground">
                {old ?
                    dir === "out" ?
                        t("investor_ledger.old_out", { defaultValue: "Noyabrdan oldingi sana: kassaga tegmaydi, investorning balansi shu summaga kamayadi." })
                    :   t("investor_ledger.old_in", { defaultValue: "Noyabrdan oldingi sana: kassaga tegmaydi, investorning balansi shu summaga ko'payadi." })
                : dir === "out" ?
                    t("investor_ledger.give_hint", { defaultValue: "Pul kassadan chiqadi va investorning balansi shu summaga kamayadi." })
                :   t("investor_ledger.take_hint", { defaultValue: "Pul kassaga kiradi va investorning balansi shu summaga ko'payadi." })}
            </p>
        </Shell>
    )
}
