import { WAREHOUSE_PRODUCTS, WAREHOUSE_UNITS } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { usePatch } from "@/hooks/usePatch"
import { usePost } from "@/hooks/usePost"
import { handleFormError } from "@/lib/show-form-errors"
import type { WhProduct, WhUnit } from "@/pages/home/ombor/types"
import { useGlobalStore } from "@/store/global-store"
import { useQueryClient } from "@tanstack/react-query"
import { zodResolver } from "@hookform/resolvers/zod"
import { productSchema } from "@/lib/form-schemas/settings-simple"
import { useForm, useWatch } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"

export type FormValues = {
    name: string
    unit: number | ""
    is_serialized: boolean
    is_fuel: boolean
    min_quantity: string
    tire_km_limit: string
    serial_prefix: string
    life_years: string
    life_months: string
    life_days: string
    service_years: string
    service_months: string
    service_days: string
}

const numberText = (value: string | number | null | undefined) =>
    value === null || value === undefined || Number(value) === 0 ?
        ""
    :   String(Number(value))

export const useProductForm = () => {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const { closeModal } = useModal("create")
    const { getData, clearKey } = useGlobalStore()
    const current = getData<WhProduct>(WAREHOUSE_PRODUCTS)

    const { data: units, isLoading: unitsLoading } =
        useGet<WhUnit[]>(WAREHOUSE_UNITS)

    const form = useForm<FormValues>({
        resolver: zodResolver(productSchema(t)) as never,
        defaultValues: {
            name: current?.name ?? "",
            unit: current?.unit ?? "",
            is_serialized: current?.is_serialized ?? false,
            is_fuel: current?.is_fuel ?? false,
            min_quantity: numberText(current?.min_quantity),
            tire_km_limit: numberText(current?.tire_km_limit),
            serial_prefix: current?.serial_prefix ?? "",
            life_years: numberText(current?.life_years),
            life_months: numberText(current?.life_months),
            life_days: numberText(current?.life_days),
            service_years: numberText(current?.service_years),
            service_months: numberText(current?.service_months),
            service_days: numberText(current?.service_days),
        },
    })
    const { control, handleSubmit } = form

    const unitId = useWatch({ control, name: "unit" })
    const isSerialized = useWatch({ control, name: "is_serialized" })
    const unitName = units?.find((unit) => unit.id === unitId)?.name

    const onSuccess = () => {
        toast.success(
            current?.id ? t("messages.success_edit") : t("messages.success_add"),
        )
        clearKey(WAREHOUSE_PRODUCTS)
        closeModal()
        queryClient.refetchQueries({ queryKey: [WAREHOUSE_PRODUCTS] })
        queryClient.invalidateQueries({ queryKey: [WAREHOUSE_UNITS] })
    }

    const onError = (error: unknown) => handleFormError(error, form)

    const { mutate: postMutate, isPending: isPendingCreate } = usePost({
        onSuccess,
        onError,
    })
    const { mutate: updateMutate, isPending: isPendingUpdate } = usePatch({
        onSuccess,
        onError,
    })

    const onSubmit = (values: FormValues) => {
        const payload = {
            name: values.name.trim(),
            unit: values.unit,
            is_serialized: values.is_serialized,
            is_fuel: values.is_fuel,
            min_quantity: values.min_quantity,
            tire_km_limit: values.tire_km_limit === "" ? null : Number(values.tire_km_limit),
            ...(values.is_serialized ?
                { serial_prefix: values.serial_prefix.trim() }
            :   {}),
            life_years: Number(values.life_years) || 0,
            life_months: Number(values.life_months) || 0,
            life_days: Number(values.life_days) || 0,
            service_years: Number(values.service_years) || 0,
            service_months: Number(values.service_months) || 0,
            service_days: Number(values.service_days) || 0,
        }
        if (current?.id) {
            updateMutate(`${WAREHOUSE_PRODUCTS}/${current.id}`, payload)
        } else {
            postMutate(WAREHOUSE_PRODUCTS, payload)
        }
    }

    return {
        form,
        control,
        handleSubmit,
        onSubmit,
        units,
        unitsLoading,
        unitName,
        isSerialized,
        isPending: isPendingCreate || isPendingUpdate,
    }
}
