import { moneyPayload } from "@/lib/money-payload"
import { SETTINGS_PETROL_STATIONS } from "@/constants/api-endpoints"
import { usePost } from "@/hooks/usePost"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import type { TFunction } from "i18next"
import type { UseFormReturn } from "react-hook-form"
import { LAST_KEY, type FormValues } from "./add-expense-types"

export const emptyExpenseValues = (vehicle: FormValues["vehicle"], other_vehicle: FormValues["other_vehicle"]): FormValues => ({
    vehicle,
    other_vehicle,
    amount: "",
    quantity: "",
    comment: "",
    trip: "",
    order: "",
    receipt: null,
    paid_at: null,
})

type Args = {
    t: TFunction
    stationId: number
    isOther: boolean
    form: UseFormReturn<FormValues>
    setData: (key: string, value: unknown) => void
    closeModal: () => void
}

export const useSaveExpense = ({ t, stationId, isOther, form, setData, closeModal }: Args) => {
    const queryClient = useQueryClient()
    const { mutate, isPending } = usePost({
        onSuccess: () => {
            toast.success(t("toast.expense_added"))
            const current = form.getValues()
            setData(LAST_KEY(stationId), {
                vehicle: current.vehicle,
                other_vehicle: current.other_vehicle,
                isOther,
            })
            form.reset(emptyExpenseValues(current.vehicle, current.other_vehicle))
            queryClient.refetchQueries({
                predicate: (q) =>
                    String(q.queryKey[0]).includes("petrol-stations"),
            })
            closeModal()
        },
    })

    const onSubmit = (values: FormValues) => {
        const fields: Record<string, string | number | null | File | undefined> = {
            ...(isOther
                ? { other_vehicle: values.other_vehicle }
                : { vehicle: values.vehicle }),
            amount: moneyPayload(values.amount),
            quantity: Number(values.quantity),
            comment: values.comment || null,
            trip: isOther ? null : values.trip || null,
            order: isOther ? null : values.order || null,
            paid_at: values.paid_at ? new Date(values.paid_at).toISOString() : null,
        }
        const url = `${SETTINGS_PETROL_STATIONS}/${stationId}/expense`

        if (values.receipt instanceof File) {
            const formData = new FormData()
            Object.entries(fields).forEach(([key, value]) => {
                if (value === null || value === undefined) return
                formData.append(key, String(value))
            })
            formData.append("receipt", values.receipt)
            mutate(url, formData)
        } else {
            mutate(url, fields)
        }
    }
    return { onSubmit, isPending }
}
