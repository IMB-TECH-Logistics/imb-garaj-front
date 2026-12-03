import type { ListResponse } from "@/types/others"
import { useQueryClient } from "@tanstack/react-query"
import { useEffect } from "react"
import { useFieldArray, useForm } from "react-hook-form"
import { toast } from "sonner"

import { FormCombobox } from "@/components/form/combobox"
import FormInput from "@/components/form/input"
import { FormNumberInput } from "@/components/form/number-input"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
    MANAGERS_CASHFLOW,
    MANAGERS_EXPENSES,
    SETTINGS_EXPENSES,
    SETTINTS_PAYMENT_TYPE,
} from "@/constants/api-endpoints"
import { useDelete } from "@/hooks/useDelete"
import { useGet } from "@/hooks/useGet"
import { usePatch } from "@/hooks/usePatch"
import { usePost } from "@/hooks/usePost"
import { useGlobalStore } from "@/store/global-store"
import { Check, Edit, Plus, Trash } from "lucide-react"
import { useTranslation } from "react-i18next"

export type ExpensesManager = {
    backendId?: number | undefined
    id?: number | undefined
    amount: number
    category: number
    payment_type: number
    comment: string
    editable?: boolean | undefined
}

type FormValues = {
    expenses: ExpensesManager[]
}

type Props = {
    expenses: ExpensesManager[]
}

export default function ExpensesModal({ expenses }: Props) {
    const { t } = useTranslation()
    const { getData } = useGlobalStore()
    const currentSelected = getData<{ id?: number | undefined }>("expense-id")
    const queryClient = useQueryClient()

    const { data: payments } = useGet<ListResponse<{ id: number; name: string }>>(SETTINTS_PAYMENT_TYPE, {
        params: { page_size: 100000 },
    })
    const { data: category } = useGet<ListResponse<{ id: number; name: string }>>(SETTINGS_EXPENSES, {
        params: { trip: 3 },
    })

    const { mutate: createExpense } = usePost()
    const { mutate: editExpense } = usePatch()
    const { mutate: deleteExpense } = useDelete()

    const form = useForm<FormValues>({ defaultValues: { expenses: [] } })
    const { control, reset, getValues } = form
    const { fields, append, remove, update } = useFieldArray({
        control,
        name: "expenses",
    })
    useEffect(() => {
        if (expenses?.length) {
            reset({
                expenses: expenses.map((e) => ({
                    ...e,
                    editable: false,
                    backendId: e.id,
                })),
            })
        }
    }, [expenses, reset])

    const handleAdd = () =>
        append({
            amount: 0,
            category: 0,
            payment_type: 0,
            comment: "",
            editable: true,
        })

    const handleDelete = (index: number, backendId?: number) => {
        if (backendId) {
            deleteExpense(`${MANAGERS_EXPENSES}/${backendId}`, {
                onSuccess: () => {
                    toast.success(t("toast.deleted"))
                    queryClient.invalidateQueries({
                        queryKey: [MANAGERS_CASHFLOW],
                    })
                },
            })
        }
        remove(index)
    }

    const handleEditToggle = (index: number) => {
        const field = getValues(`expenses.${index}`)
        update(index, { ...field, editable: !field.editable })
    }

    const handleSave = (index: number) => {
        const expense = getValues(`expenses.${index}`)
        const payload = {
            amount: expense.amount,
            category: expense.category,
            payment_type: expense.payment_type,
            comment: expense.comment,
        }

        if (expense.backendId) {
            editExpense(`${MANAGERS_EXPENSES}/${expense.backendId}`, payload, {
                onSuccess: () => {
                    toast.success(t("toast.updated"))
                    update(index, { ...expense, editable: false })
                    queryClient.invalidateQueries({
                        queryKey: [MANAGERS_CASHFLOW],
                    })
                },
            })
        } else {
            // Yaratish yo'li: `manager/cashflow/` (`manager/expense/` faqat PATCH/DELETE uchun); action -1 = xarajat
            createExpense(
                MANAGERS_CASHFLOW,
                { trip: currentSelected?.id, action: -1, ...payload },
                {
                    onSuccess: () => {
                        toast.success(t("toast.added"))
                        update(index, { ...expense, editable: false })
                        queryClient.invalidateQueries({
                            queryKey: [MANAGERS_CASHFLOW],
                        })
                    },
                },
            )
        }
    }

    return (
        <div className="space-y-4">
            <div className="flex justify-end">
                <Button onClick={handleAdd} size="sm">
                    <Plus className="h-4 w-4 mr-2" /> {t("actions.add")}
                </Button>
            </div>

            <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 no-scrollbar-x">
                {fields.length === 0 && (
                    <p className="text-center text-muted-foreground py-8">
                        {t("page.no_expenses")}
                    </p>
                )}

                {fields.map((field, index) => (
                    <Card key={field.id ?? index} className="p-3 relative">
                        <div className="grid grid-cols-2 gap-2">
                            <FormNumberInput
                                control={control}
                                name={`expenses.${index}.amount`}
                                label={t("form.amount")}
                                disabled={!field.editable}
                                thousandSeparator=" "
                                decimalScale={2}
                                required
                            />

                            <div
                                className={`pointer-events-${field.editable ? "auto" : "none"} opacity-${field.editable ? "100" : "60"}`}
                            >
                                <FormCombobox
                                    label={t("table.category")}
                                    control={control}
                                    name={`expenses.${index}.category`}
                                    options={category?.results}
                                    valueKey="id"
                                    labelKey="name"
                                    required
                                />
                            </div>

                            <div
                                className={`pointer-events-${field.editable ? "auto" : "none"} opacity-${field.editable ? "100" : "60"}`}
                            >
                                <FormCombobox
                                    label={t("form.payment_type")}
                                    control={control}
                                    name={`expenses.${index}.payment_type`}
                                    options={payments?.results}
                                    valueKey="id"
                                    labelKey="name"
                                    required
                                />
                            </div>

                            <FormInput
                                methods={form}
                                name={`expenses.${index}.comment`}
                                label={t("form.comment")}
                                readOnly={!field.editable}
                                disabled={!field.editable}
                            />
                        </div>

                        <div className="flex justify-end gap-2 mt-3">
                            <Button aria-label={t("actions.edit")}
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => handleEditToggle(index)}
                            >
                                <Edit className="w-4 h-4" />
                            </Button>

                            <Button aria-label={t("actions.delete")}
                                type="button"
                                variant="destructive"
                                size="sm"
                                onClick={() =>
                                    handleDelete(index, field?.backendId)
                                }
                            >
                                <Trash className="w-4 h-4" />
                            </Button>
                            {field.editable && (
                                <Button
                                    type="button"
                                    size="sm"
                                    onClick={() => handleSave(index)}
                                >
                                    <Check className="h-4 w-4 mr-1" /> {t("actions.save")}
                                </Button>
                            )}
                        </div>
                    </Card>
                ))}
            </div>
        </div>
    )
}
