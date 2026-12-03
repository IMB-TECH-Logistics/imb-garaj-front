import { moneyPayload } from "@/lib/money-payload"
import { tushumRowResolver } from "@/lib/form-schemas/h2"
import { FormCombobox } from "@/components/form/combobox"
import FormInput from "@/components/form/input"
import { FormNumberInput } from "@/components/form/number-input"
import { Button } from "@/components/ui/button"
import { ORDER_CASHFLOWS } from "@/constants/api-endpoints"
import { useConfirm } from "@/hooks/useConfirm"
import { useDelete } from "@/hooks/useDelete"
import { usePatch } from "@/hooks/usePatch"
import { usePost } from "@/hooks/usePost"
import { formatMoneyText } from "@/lib/format-money"
import { useQueryClient } from "@tanstack/react-query"
import { Trash2, X } from "lucide-react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"

export type PaymentType = { id: number; name: string }

export type OrderCashflow = {
    id: number
    order: number
    action: number
    amount: number | string
    gross_amount?: number | string | null | undefined
    payment_type: number
    category: number | null
    comment?: string | null | undefined
}

export type RowValues = {
    amount: number | string
    payment_type: number | null
    comment?: string | null | undefined
}

// Backend javobdagi summa doim so'mda (eski USD yozuvlarni ham server o'giradi)
export const initialAmount = (row: OrderCashflow | null): number | string =>
    row ? (row.gross_amount ?? row.amount) : ""

// Income action — matches manager-reys/create-reys submission and the backend's
// CashFlow.Action.INCOME used when an order is created with incomes.
export const INCOME_ACTION = 1

export const CASHFLOWS_QUERY_PREFIX = ORDER_CASHFLOWS

export const TushumRow = ({
    initial,
    paymentTypes,
    orderId,
    inheritedCategory,
    onDone,
    onCancelDraft,
}: {
    initial: OrderCashflow | null
    paymentTypes: PaymentType[]
    orderId: number
    inheritedCategory: number | null
    onDone: () => void
    onCancelDraft?: (() => void) | undefined
}) => {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const confirm = useConfirm()
    const isNew = !initial

    const form = useForm<RowValues>({
        resolver: tushumRowResolver(t),
        defaultValues: {
            amount: initialAmount(initial),
            payment_type: initial?.payment_type ?? null,
            comment: initial?.comment ?? "",
        },
    })

    const { control, handleSubmit } = form

    const refresh = () =>
        queryClient.invalidateQueries({ queryKey: [CASHFLOWS_QUERY_PREFIX] })

    const { mutate: create, isPending: creating } = usePost({
        onSuccess: () => {
            toast.success(t("toast.income_added"))
            refresh()
            onDone()
        },
    })

    const { mutate: update, isPending: updating } = usePatch({
        onSuccess: () => {
            toast.success(t("toast.income_updated"))
            refresh()
            onDone()
        },
    })

    const { mutate: remove, isPending: removing } = useDelete({
        onSuccess: () => {
            toast.success(t("toast.income_deleted"))
            refresh()
        },
    })

    const submit = (v: RowValues) => {
        if (v.payment_type == null) {
            toast.error(t("toast.error_select_payment"))
            return
        }

        if (!Number(v.amount)) {
            toast.error(t("toast.error_enter_amount"))
            return
        }

        if (isNew) {
            create(ORDER_CASHFLOWS, {
                order: orderId,
                action: INCOME_ACTION,
                category: inheritedCategory,
                amount: moneyPayload(v.amount),
                payment_type: v.payment_type,
                currency: 1,
                comment: v?.comment,
            })
        } else {
            // Faqat o'zgargan maydonlar yuboriladi (summa o'zgarmasa amount/currency ketmaydi)
            const payload: Record<string, unknown> = {}
            if (Number(v.amount) !== Number(initialAmount(initial))) {
                payload.amount = moneyPayload(v.amount)
                payload.currency = 1
            }
            if (v.payment_type !== initial!.payment_type) {
                payload.payment_type = v.payment_type
            }
            if ((v.comment ?? "") !== (initial!.comment ?? "")) {
                payload.comment = v.comment
            }
            if (Object.keys(payload).length === 0) {
                onDone()
                return
            }
            update(`${ORDER_CASHFLOWS}/${initial!.id}`, payload)
        }
    }

    const pending = creating || updating || removing

    return (
        <div className="flex items-end gap-2">
            <div className="flex-1">
                <FormNumberInput
                    name="amount"
                    control={control}
                    thousandSeparator=" "
                    allowNegative={false}
                    decimalScale={2}
                    placeholder="0"
                />
            </div>

            <div className="flex-[1.4]">
                <FormCombobox
                    name="payment_type"
                    control={control}
                    options={paymentTypes}
                    valueKey="id"
                    labelKey="name"
                    placeholder={t("form.payment_type")}
                />
            </div>

            <div>
                <FormInput
                    name="comment"
                    methods={form}
                    required
                    placeholder={t("form.comment")}
                />
            </div>

            <Button
                type="button"
                size="sm"
                loading={pending}
                onClick={handleSubmit(submit)}
            >
                {t("actions.save")}
            </Button>

            {!isNew && (
                <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={async () => {
                        const ok = await confirm({
                            title: t("messages.confirm_delete"),
                            description: formatMoneyText(Number(initial!.amount)),
                        })
                        if (ok) remove(`${ORDER_CASHFLOWS}/${initial!.id}`)
                    }}
                    disabled={pending}
                    title={t("actions.delete")}
                >
                    <Trash2 size={16} className="text-destructive" />
                </Button>
            )}

            {isNew && onCancelDraft && (
                <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={onCancelDraft}
                    disabled={pending}
                    title={t("actions.cancel")}
                >
                    <X size={16} />
                </Button>
            )}
        </div>
    )
}
