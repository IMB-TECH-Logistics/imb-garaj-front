import { moneyPayload } from "@/lib/money-payload"
import { FormCombobox } from "@/components/form/combobox"
import FormInput from "@/components/form/input"
import { FormNumberInput } from "@/components/form/number-input"
import { Button } from "@/components/ui/button"
import {
    ORDER_CASHFLOWS,
    SETTINGS_SELECTABLE_EXPENSE_CATEGORY,
    SETTINTS_PAYMENT_TYPE,
} from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { usePatch } from "@/hooks/usePatch"
import { usePost } from "@/hooks/usePost"
import { useGlobalStore } from "@/store/global-store"
import { useQueryClient } from "@tanstack/react-query"
import { useParams, useSearch } from "@tanstack/react-router"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { reqMsg, requiredValue, formSchema } from "@/lib/required-schema"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import type { ExpenseCategory } from '@/types/trip'
import type { ListResponse } from '@/types/others'
import type { RolesType } from '@/types/settings/roles'

interface CashflowForm {
    payment_type: string | number
    action: number
    amount: number
    category: number
    comment: string
}

const AddCashflow = () => {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const { getData, clearKey } = useGlobalStore()
    const { closeModal } = useModal("create-order-cashflow")
    useSearch({ strict: false })
   const { childId } = useParams({ strict: false })

    const { data: paymentTypes } = useGet<ListResponse<RolesType>>(
        SETTINTS_PAYMENT_TYPE,
    )
    const { data: categoryData } = useGet<ExpenseCategory[]>(
        SETTINGS_SELECTABLE_EXPENSE_CATEGORY,
    )
    const currentCashflow = getData<CashflowForm & { id?: number | undefined }>(
        ORDER_CASHFLOWS,
    )

    const form = useForm<CashflowForm>({
        defaultValues: {
            action: currentCashflow?.action,
            amount: currentCashflow?.amount,
            category: currentCashflow?.category,
            comment: currentCashflow?.comment,
            payment_type: currentCashflow?.payment_type,
        } as never,
        resolver: zodResolver(
            formSchema({
                action: requiredValue(reqMsg.select(t, t("form.action_type"))),
                category: requiredValue(reqMsg.select(t, t("form.expense_type"))),
                payment_type: requiredValue(reqMsg.select(t, t("form.payment_type"))),
                amount: requiredValue(reqMsg.number(t, t("table.amount"))),
                comment: requiredValue(reqMsg.input(t, t("form.comment"))),
            }),
        ),
    })

    const { handleSubmit, control, reset } = form

    const onSuccess = () => {
        toast.success(
            currentCashflow?.id ? t("toast.updated") : t("toast.added"),
        )
        reset()
        clearKey(ORDER_CASHFLOWS)
        closeModal()
        queryClient.invalidateQueries({
            queryKey: [ORDER_CASHFLOWS],
        })
    }

    const { mutate: create, isPending: creating } = usePost({ onSuccess })
    const { mutate: update, isPending: updating } = usePatch({ onSuccess })

    const onSubmit = (data: CashflowForm) => {
        if (!childId) return

        const payload = {
            order:childId,
            action: data.action,
            amount: moneyPayload(data.amount),
            category: data.category,
            comment: data.comment,
            payment_type: data.payment_type,
        }

        if (currentCashflow?.id) {
            update(`${ORDER_CASHFLOWS}/${currentCashflow.id}`, payload)
        } else {
            create(ORDER_CASHFLOWS, payload)
        }
    }

    if (!childId) {
        return (
            <div className="text-sm text-muted-foreground">
                {t("page.no_expenses")}
            </div>
        )
    }

    return (
        <form
            onSubmit={handleSubmit(onSubmit)}
            className="grid grid-cols-2 gap-4"
        >
            <FormCombobox
                required
                label={t("form.action_type")}
                name="action"
                control={control}
                options={[
                    { id: 1, name: t("form.driver_to_manager") },
                    { id: 2, name: t("form.manager_to_driver") },
                ]}
                valueKey="id"
                labelKey="name"
            />
            <FormCombobox
                required
                label={t("form.expense_type")}
                name="category"
                control={control}
                options={categoryData}
                valueKey="id"
                labelKey="name"
            />
            <FormCombobox
                required
                label={t("form.payment_type")}
                name="payment_type"
                control={control}
                options={paymentTypes?.results}
                valueKey="id"
                labelKey="name"
                placeholder={t("form.select_type")}
            />

            <FormNumberInput
                required
                name="amount"
                label={t("table.amount")}
                thousandSeparator=" "
                allowNegative={false}
                decimalScale={2}
                control={control}
                placeholder="0 UZS"
            />
            <FormInput required name="comment" label={t("form.comment")} methods={form} />

            <div className="col-span-2 flex justify-end pt-4">
                <Button
                    type="submit"
                    loading={creating || updating}
                    disabled={creating || updating}
                >
                    {t("actions.save")}
                </Button>
            </div>
        </form>
    )
}

export default AddCashflow
