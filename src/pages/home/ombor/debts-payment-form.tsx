import { FormDatePicker } from "@/components/form/date-picker"
import { FormNumberInput } from "@/components/form/number-input"
import FormTextarea from "@/components/form/textarea"
import { Button } from "@/components/ui/button"
import { WAREHOUSE_DEBT_PAYMENTS } from "@/constants/api-endpoints"
import { useModal } from "@/hooks/useModal"
import { usePost } from "@/hooks/usePost"
import { formatMoney } from "@/lib/format-money"
import { useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { reqMsg, requiredValue, formSchema } from "@/lib/required-schema"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import type { WhDebtor } from "./types"
import { collectErrors, toNumber, todayISO } from "./utils"
import type { ApiError } from "@/lib/api-error"

export const PAYMENT_MODAL_KEY = "wh-debt-payment"
export const PAYMENT_DELETE_KEY = "wh-debt-payment-delete"

export const invalidateWarehouse = (
    queryClient: ReturnType<typeof useQueryClient>,
) =>
    queryClient.invalidateQueries({
        predicate: (query) =>
            String(query.queryKey[0]).startsWith("warehouse/"),
    })

export type PaymentValues = {
    amount: string
    date: string
    comment: string
}

export const PaymentForm = ({ debtor }: { debtor: WhDebtor }) => {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const { closeModal } = useModal(PAYMENT_MODAL_KEY)
    const [serverError, setServerError] = useState("")
    const balance = toNumber(debtor.balance)

    const form = useForm<PaymentValues>({
        defaultValues: {
            amount: balance > 0 ? String(balance) : "",
            date: todayISO(),
            comment: "",
        },
        resolver: zodResolver(
            formSchema({
                amount: requiredValue(reqMsg.number(t, t("form.amount"))),
                date: requiredValue(reqMsg.date(t)),
            }),
        ),
    })
    const { control, handleSubmit, watch } = form
    const amount = toNumber(watch("amount"))

    const { mutate, isPending } = usePost({
        onSuccess: () => {
            toast.success(t("wh.debt.payment_saved"))
            closeModal()
            invalidateWarehouse(queryClient)
        },
        onError: (error: ApiError) => {
            const messages = collectErrors(error?.response?.data)
            setServerError(messages.join(" · ") || t("messages.error"))
        },
    })

    const validationError =
        !(amount > 0) ? t("wh.debt.err_amount")
        : amount > balance ? t("wh.debt.err_max")
        : ""

    const onSubmit = (values: PaymentValues) => {
        setServerError("")
        mutate(WAREHOUSE_DEBT_PAYMENTS, {
            tenant: debtor.id,
            amount: values.amount,
            date: values.date,
            comment: values.comment.trim() || undefined,
        })
    }

    const error = validationError || serverError

    return (
        <form
            onSubmit={handleSubmit(onSubmit)}
            className="flex flex-col gap-3 p-0.5"
        >
            <div className="rounded-lg bg-muted/60 p-3 flex items-center justify-between gap-3">
                <div>
                    <div className="text-xs text-muted-foreground">
                        {t("wh.debt.debtor")}
                    </div>
                    <div className="font-medium">{debtor.name}</div>
                </div>
                <div className="text-right">
                    <div className="text-xs text-muted-foreground">
                        {t("wh.debt.balance")}
                    </div>
                    <div className="font-medium tabular-nums">
                        {formatMoney(debtor.balance)} {t("page.som")}
                    </div>
                </div>
            </div>
            <FormNumberInput
                required
                name="amount"
                label={t("form.amount")}
                control={control}
                allowNegative={false}
                decimalScale={2}
                isAllowed={(v) => (v.floatValue ?? 0) <= balance}
            />
            <FormDatePicker
                required
                fullWidth
                name="date"
                label={t("form.date")}
                control={control}
            />
            <FormTextarea
                name="comment"
                label={t("form.comment")}
                methods={form}
            />
            <div className="flex items-center justify-end gap-3 pt-1">
                {error && (
                    <span className="text-xs text-destructive">{error}</span>
                )}
                <Button
                    type="submit"
                    className="min-w-36"
                    disabled={!!validationError}
                    loading={isPending}
                >
                    {t("wh.debt.accept_payment")}
                </Button>
            </div>
        </form>
    )
}
