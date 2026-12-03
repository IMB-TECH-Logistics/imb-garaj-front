import { moneyPayload } from "@/lib/money-payload"
import FormTextarea from "@/components/form/textarea"
import { FormNumberInput } from "@/components/form/number-input"
import { Button } from "@/components/ui/button"
import { SETTINGS_PETROL_STATIONS } from "@/constants/api-endpoints"
import { useModal } from "@/hooks/useModal"
import { usePatch } from "@/hooks/usePatch"
import { useGlobalStore } from "@/store/global-store"
import { useQueryClient } from "@tanstack/react-query"
import { useEffect } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { cashFlowSchema } from "@/lib/form-schemas/settings-simple"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { type StationCashFlowRow } from "./cashflow-cols"
import { useTranslation } from "react-i18next"

const STORE_KEY = "petrol-cash-flow"

type FormValues = {
    amount: string | number | ""
    quantity: string | number | ""
    comment: string
}


export const useEditCashFlowStore = () => {
    const { setData, getData, clearKey } = useGlobalStore()
    const { openModal } = useModal("petrol-cash-flow-edit")
    return {
        open: (row: StationCashFlowRow) => {
            setData(STORE_KEY, row)
            openModal()
        },
        get: () => getData<StationCashFlowRow>(STORE_KEY),
        clear: () => clearKey(STORE_KEY),
    }
}

const EditCashFlowModal = () => {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const { closeModal } = useModal("petrol-cash-flow-edit")
    const { getData, clearKey } = useGlobalStore()
    const current = getData<StationCashFlowRow>(STORE_KEY)

    const form = useForm<FormValues>({
        resolver: zodResolver(cashFlowSchema(t)) as never,
        defaultValues: {
            amount: current?.amount ?? "",
            quantity: current?.liters ?? "",
            comment: current?.comment ?? "",
        },
    })
    const { control, handleSubmit, reset } = form

    useEffect(() => {
        if (!current?.id) return
        reset({
            amount: current.amount ?? "",
            quantity: current.liters ?? "",
            comment: current.comment ?? "",
        })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- forma faqat yozuv id si o'zgarganda to'ldiriladi; current maydonlari qo'shilsa so'rov yangilanishida kiritilgan qiymat o'chadi
    }, [current?.id, reset])

    const { mutate, isPending } = usePatch({
        onSuccess: () => {
            toast.success(t("toast.updated"))
            queryClient.refetchQueries({ queryKey: [SETTINGS_PETROL_STATIONS] })
            queryClient.refetchQueries({
                predicate: (q) =>
                    String(q.queryKey[0]).includes("petrol-stations"),
            })
            clearKey(STORE_KEY)
            closeModal()
        },
    })

    const onSubmit = (values: FormValues) => {
        if (!current?.id) return
        mutate(`${SETTINGS_PETROL_STATIONS}/cash-flows/${current.id}`, {
            amount: moneyPayload(values.amount),
            ...(values.quantity !== "" && { quantity: Number(values.quantity) }),
            comment: values.comment || null,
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
                        placeholder={`${t("form.example")}: 1 000 000`}
                        thousandSeparator=" "
                        decimalScale={2}
                    />
                </div>
            </div>


            {current?.liters != null && (
                <FormNumberInput
                    control={control}
                    label={`${t("form.quantity")} (${current.unit === "m3" ? t("settings.petrol.unit_m3") : t("settings.petrol.unit_liter")})`}
                    name="quantity"
                    placeholder={`${t("form.example")}: 50`}
                    thousandSeparator=" "
                    decimalScale={2}
                />
            )}

            <FormTextarea label={t("form.comment")} name="comment" methods={form} />

            <div className="flex justify-end mt-1">
                <Button className="min-w-32" type="submit" loading={isPending}>
                    {t("actions.save")}
                </Button>
            </div>
        </form>
    )
}

export default EditCashFlowModal
