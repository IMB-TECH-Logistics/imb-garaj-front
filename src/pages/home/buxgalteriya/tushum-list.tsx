import { FormCombobox } from "@/components/form/combobox"
import FormInput from "@/components/form/input"
import { FormNumberInput } from "@/components/form/number-input"
import { Button } from "@/components/ui/button"
import {
    ORDER_CASHFLOWS,
    SETTINTS_PAYMENT_TYPE,
} from "@/constants/api-endpoints"
import { useConfirm } from "@/hooks/useConfirm"
import { useDelete } from "@/hooks/useDelete"
import { useGet } from "@/hooks/useGet"
import { usePatch } from "@/hooks/usePatch"
import { usePost } from "@/hooks/usePost"
import { formatMoney } from "@/lib/format-money"
import { useQueryClient } from "@tanstack/react-query"
import { Plus, Trash2, X } from "lucide-react"
import { useRef, useState } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import type { ListResponse } from '@/types/others'

type PaymentType = { id: number; name: string }

export type OrderCashflow = {
    id: number
    order: number
    action: number
    amount: number | string
    gross_amount?: number | string | null
    payment_type: number
    category: number | null
    comment?: string | null
}

type RowValues = {
    amount: number | string
    payment_type: number | null
    comment?: string | null
}

// Backend javobdagi summa doim so'mda (eski USD yozuvlarni ham server o'giradi)
const initialAmount = (row: OrderCashflow | null): number | string =>
    row ? (row.gross_amount ?? row.amount) : ""

// Income action — matches manager-reys/create-reys submission and the backend's
// CashFlow.Action.INCOME used when an order is created with incomes.
const INCOME_ACTION = 1

const CASHFLOWS_QUERY_PREFIX = ORDER_CASHFLOWS

const TushumRow = ({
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
    onCancelDraft?: () => void
}) => {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const confirm = useConfirm()
    const isNew = !initial

    const form = useForm<RowValues>({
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
                amount: Number(v.amount),
                payment_type: v.payment_type,
                currency: 1,
                comment: v?.comment,
            })
        } else {
            // Faqat o'zgargan maydonlar yuboriladi (summa o'zgarmasa amount/currency ketmaydi)
            const payload: Record<string, unknown> = {}
            if (Number(v.amount) !== Number(initialAmount(initial))) {
                payload.amount = Number(v.amount)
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
                            description: formatMoney(Number(initial!.amount)),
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

const TushumList = ({ orderId }: { orderId: number }) => {
    const { t } = useTranslation()
    const { data: paymentTypes } = useGet<ListResponse<PaymentType>>(
        SETTINTS_PAYMENT_TYPE,
        { params: { page_size: 10000 } },
    )

    const { data: cashflows, isLoading } = useGet<ListResponse<OrderCashflow>>(
        ORDER_CASHFLOWS,
        {
            params: {
                order: orderId,
                action: INCOME_ACTION,
                page_size: 10000,
            },
            enabled: !!orderId,
        },
    )

    const [draftIds, setDraftIds] = useState<number[]>([])
    const draftCounterRef = useRef(0)
    const addDraft = () =>
        setDraftIds((ids) => [...ids, ++draftCounterRef.current])
    const removeDraft = (id: number) =>
        setDraftIds((ids) => ids.filter((x) => x !== id))

    const rows = cashflows?.results ?? []
    const inheritedCategory = rows[0]?.category ?? null
    const paymentTypeOptions = paymentTypes?.results ?? []

    return (
        <div className="md:col-span-2 flex flex-col gap-3 rounded-lg border bg-card/50 p-3">
            <div className="flex items-center justify-between">
                <span className="text-sm font-medium">{t("page.income_list")}</span>
                <Button
                    type="button"
                    size="sm"
                    onClick={addDraft}
                >
                    <Plus size={14} className="mr-1" />
                    {t("actions.add_income_btn")}
                </Button>
            </div>

            {isLoading && (
                <div className="text-sm text-muted-foreground">
                    {t("messages.loading")}
                </div>
            )}

            {!isLoading && rows.length === 0 && draftIds.length === 0 && (
                <div className="text-sm text-muted-foreground">
                    {t("status.no_record")}
                </div>
            )}

            {rows.map((cf) => (
                <TushumRow
                    key={cf.id}
                    initial={cf}
                    paymentTypes={paymentTypeOptions}
                    orderId={orderId}
                    inheritedCategory={inheritedCategory}
                    onDone={() => {}}
                />
            ))}

            {draftIds.map((draftId) => (
                <TushumRow
                    key={`draft-${draftId}`}
                    initial={null}
                    paymentTypes={paymentTypeOptions}
                    orderId={orderId}
                    inheritedCategory={inheritedCategory}
                    onDone={() => removeDraft(draftId)}
                    onCancelDraft={() => removeDraft(draftId)}
                />
            ))}
        </div>
    )
}

export default TushumList
