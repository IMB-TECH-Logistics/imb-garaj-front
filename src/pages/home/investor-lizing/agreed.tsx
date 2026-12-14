import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { MonthPicker } from "@/components/ui/month-picker"
import { usePatch } from "@/hooks/usePatch"
import { format } from "date-fns"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { LEASING, useLeasingOptions } from "./api"
import { Currency, LeaseContract } from "./calc"
import { Field, inputText, money, MoneyInput } from "./parts"

const BALANCE_START = "2026-11"

export const useAgreed = (initial?: LeaseContract) => {
    const [amount, setAmount] = useState(initial?.agreed_monthly == null ? "" : inputText(initial.agreed_monthly))
    const [from, setFrom] = useState(initial ? (initial.agreed_from ?? BALANCE_START) : format(new Date(), "yyyy-MM"))
    const body = amount ? { agreed_monthly: String(money(amount)), agreed_from: from } : initial?.agreed.length ? { agreed_monthly: null } : {}
    return { amount, setAmount, from, setFrom, body }
}

export const AgreedFields = ({ state, currency, autoFocus }: { state: ReturnType<typeof useAgreed>; currency: Currency; autoFocus?: boolean }) => {
    const { t } = useTranslation()
    const [y = 2026, m = 1] = state.from.split("-").map(Number)
    return (
        <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field
                    label={
                        currency === "USD" ?
                            t("leasing.agreed_usd", { defaultValue: "Oyiga to'laydi (dollar)" })
                        :   t("leasing.agreed_uzs", { defaultValue: "Oyiga to'laydi (so'm)" })
                    }
                >
                    <MoneyInput decimal={currency === "USD"} autoFocus={!!autoFocus} value={state.amount} onChange={state.setAmount} />
                </Field>
                <Field label={t("leasing.agreed_from", { defaultValue: "Qaysi oydan" })}>
                    <MonthPicker selectedMonth={new Date(y, m - 1, 1)} onMonthSelect={(d) => state.setFrom(format(d, "yyyy-MM"))} />
                </Field>
            </div>
            <p className="text-xs text-muted-foreground">
                {t("leasing.agreed_hint", {
                    defaultValue: "Oldi-berdi balansidan shu summa ayiriladi. Summa keyin o'zgarsa, yangi oyni tanlang: oldingi oylar eski summada qoladi.",
                })}
            </p>
        </>
    )
}

export const AgreedDialog = ({ contract, onClose }: { contract: LeaseContract; onClose: () => void }) => {
    const { t } = useTranslation()
    const state = useAgreed(contract)
    const { mutate, isPending } = usePatch(useLeasingOptions({ onSuccess: onClose }))
    return (
        <Dialog open onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {t("leasing.agreed_title", { defaultValue: "Investor haqiqatda to'laydi" })}
                        <span className="ml-2 font-normal text-muted-foreground">· {contract.vehicles.map((v) => v.plate).join(", ")}</span>
                    </DialogTitle>
                </DialogHeader>
                <div className="flex flex-col gap-3">
                    <AgreedFields state={state} currency={contract.currency} autoFocus />
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>
                        {t("actions.cancel")}
                    </Button>
                    <Button loading={isPending} disabled={!state.amount && !contract.agreed.length} onClick={() => mutate(`${LEASING}/${contract.id}`, state.body)}>
                        {t("actions.save")}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
