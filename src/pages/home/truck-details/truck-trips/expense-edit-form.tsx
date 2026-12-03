import { moneyPayload } from "@/lib/money-payload"
import { FormCombobox } from "@/components/form/combobox"
import FormTextarea from "@/components/form/textarea"
import { FormNumberInput } from "@/components/form/number-input"
import { Button } from "@/components/ui/button"
import {
    MANAGERS_CASHFLOW,
    MANAGERS_EXPENSES,
    SETTINGS_SELECTABLE_EXPENSE_CATEGORY,
    SETTINTS_PAYMENT_TYPE,
} from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { usePatch } from "@/hooks/usePatch"
import { useGlobalStore } from "@/store/global-store"
import { useQueryClient } from "@tanstack/react-query"
import { useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { reqMsg, requiredValue, formSchema } from "@/lib/required-schema"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import type { ExpenseCategory } from '@/types/trip'
import type { ListResponse } from '@/types/others'
import type { RolesType } from '@/types/settings/roles'

export const EXPENSE_EDIT_MODAL_KEY = "trip-expense-edit"
export const EXPENSE_EDIT_STORE_KEY = "trip-expense-edit-row"

type EditFormValues = {
    amount: number | string
    category: number | string
    payment_type: number | string
    comment: string
}

export default function ExpenseEditForm() {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const { getData, clearKey } = useGlobalStore()
    const { closeModal } = useModal(EXPENSE_EDIT_MODAL_KEY)

    const editItem = getData<EditFormValues & { id?: number | undefined }>(EXPENSE_EDIT_STORE_KEY)

    const form = useForm<EditFormValues>({
        defaultValues: {
            amount: editItem?.amount ?? "",
            category: editItem?.category ?? "",
            payment_type: editItem?.payment_type ?? "",
            comment: editItem?.comment ?? "",
        },
        resolver: zodResolver(
            formSchema({
                amount: requiredValue(reqMsg.number(t, t("form.amount"))),
                category: requiredValue(reqMsg.select(t, t("table.category"))),
            }),
        ),
    })
    const { handleSubmit, control, reset } = form

    useEffect(() => {
        reset({
            amount: editItem?.amount ?? "",
            category: editItem?.category ?? "",
            payment_type: editItem?.payment_type ?? "",
            comment: editItem?.comment ?? "",
        })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- forma faqat yozuv id si o'zgarganda to'ldiriladi; editItem maydonlari qo'shilsa so'rov yangilanishida kiritilgan qiymat o'chadi
    }, [editItem?.id, reset])

    const { data: paymentTypes } = useGet<ListResponse<RolesType>>(
        SETTINTS_PAYMENT_TYPE,
        { params: { page_size: 1000000 } },
    )
    const { data: categoryData } = useGet<ExpenseCategory[]>(
        SETTINGS_SELECTABLE_EXPENSE_CATEGORY,
    )
    const { mutate: update, isPending } = usePatch()

    const onSubmit = (data: EditFormValues) => {
        if (!editItem?.id) return

        const payload = {
            amount: moneyPayload(data.amount),
            category: data.category || null,
            payment_type: data.payment_type || null,
            comment: data.comment || null,
        }

        update(`${MANAGERS_EXPENSES}/${editItem.id}`, payload, {
            onSuccess: () => {
                toast.success(t("toast.expense_updated"))
                queryClient.invalidateQueries({ queryKey: [MANAGERS_CASHFLOW] })
                clearKey(EXPENSE_EDIT_STORE_KEY)
                closeModal()
            },
        })
    }

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-3">
            <div className="flex gap-3">
                <div className="flex-1 min-w-0">
                    <FormNumberInput
                        required
                        control={control}
                        label={t("form.amount")}
                        name="amount"
                        placeholder={t("fleet.trips.amount_example")}
                        thousandSeparator=" "
                        decimalScale={2}
                    />
                </div>
            </div>
            <FormCombobox
                required
                control={control}
                label={t("table.category")}
                name="category"
                options={categoryData}
                valueKey="id"
                labelKey="name"
            />
            <FormCombobox
                control={control}
                label={t("form.payment_type")}
                name="payment_type"
                options={paymentTypes?.results ?? []}
                valueKey="id"
                labelKey="name"
            />
            <FormTextarea label={t("form.comment")} methods={form} name="comment" />
            <Button type="submit" loading={isPending} disabled={isPending} className="w-full">
                {t("actions.save")}
            </Button>
        </form>
    )
}
