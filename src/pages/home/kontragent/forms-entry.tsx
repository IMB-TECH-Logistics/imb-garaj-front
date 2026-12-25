import { moneyPayload } from "@/lib/money-payload"
import { FormCombobox } from "@/components/form/combobox"
import { FormDatePicker } from "@/components/form/date-picker"
import { FormNumberInput } from "@/components/form/number-input"
import FormTextarea from "@/components/form/textarea"
import { Button } from "@/components/ui/button"
import { useModal } from "@/hooks/useModal"
import { usePatch } from "@/hooks/usePatch"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { reqMsg, requiredValue, formSchema } from "@/lib/required-schema"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { EntryKind, LedgerRow, num, onApiError, useRefreshFinance } from "./api"
import { CONTRAGENT_ENTRY_EDIT, MAX_AMOUNT } from "./forms-consts"

export const EntryEditForm = ({ row, modalKey = CONTRAGENT_ENTRY_EDIT }: { row: LedgerRow; modalKey?: string }) => {
    const { t } = useTranslation()
    const { closeModal } = useModal(modalKey)
    const refresh = useRefreshFinance()
    const form = useForm<{ date: string; kind: EntryKind; amount: number | ""; comment: string }>({
        defaultValues: { date: row.date.slice(0, 10), kind: row.kind, amount: num(row.amount), comment: row.comment ?? "" },
        resolver: zodResolver(
            formSchema({
                date: requiredValue(reqMsg.date(t)),
                ...(row.is_manual && row.kind !== "leasing" ? { kind: requiredValue(reqMsg.select(t, t("contragent.fields.kind"))) } : {}),
                amount: requiredValue(reqMsg.number(t, t("contragent.fields.amount")), (v) => Number(v) > 0 || t("investors.errors.gt_zero")),
            }),
        ),
    })
    const pickKind = row.is_manual && row.kind !== "leasing"
    const kinds: EntryKind[] = ["goods", "service", "trip"]
    const { mutate, isPending } = usePatch({
        onSuccess: () => {
            toast.success(t("messages.success_edit"))
            closeModal()
            refresh()
        },
        onError: onApiError(t("messages.error")),
    })

    return (
        <form
            className="flex flex-col gap-3"
            onSubmit={form.handleSubmit((v) =>
                mutate(`kontragent/entries/${row.id}`, {
                    date: v.date,
                    amount: moneyPayload(v.amount),
                    comment: v.comment.trim(),
                    ...(pickKind ? { kind: v.kind } : {}),
                }),
            )}
        >
            {!row.is_manual && <p className="text-sm text-muted-foreground">{t("contragent.tx.kassa_edit_hint")}</p>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FormDatePicker required fullWidth control={form.control} name="date" label={t("contragent.fields.date")} />
                {pickKind && (
                    <FormCombobox
                        required
                        isSearch={false}
                        isClearIcon={false}
                        control={form.control}
                        name="kind"
                        label={t("contragent.fields.kind")}
                        options={kinds.map((k) => ({ id: k, name: t(`contragent.kind.${k}`) }))}
                        valueKey="id"
                        labelKey="name"
                    />
                )}
            </div>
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
            <FormTextarea name="comment" label={t("contragent.fields.comment")} methods={form} rows={3} />
            <div className="flex justify-end">
                <Button className="min-w-32" type="submit" loading={isPending}>{t("actions.save")}</Button>
            </div>
        </form>
    )
}
