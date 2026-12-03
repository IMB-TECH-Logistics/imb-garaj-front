import {
    SETTINGS_SELECTABLE_CARGO_TYPE,
    SETTINGS_SELECTABLE_CLIENT,
    SETTINGS_SELECTABLE_DISTRICT,
    SETTINGS_SELECTABLE_PAYMENT_TYPE,
    MANAGERS_ORDERS,
} from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { usePatch } from "@/hooks/usePatch"
import { usePost } from "@/hooks/usePost"
import { useGlobalStore } from "@/store/global-store"
import { useQueryClient } from "@tanstack/react-query"
import { useParams } from "@tanstack/react-router"
import { useFieldArray, useForm } from "react-hook-form"
import { useMemo } from "react"
import { tripOrdersResolver } from "@/lib/form-schemas/r10b"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import type { DistrictType, TripOrdersRow } from '@/types/trip'

type ClientType = {
    id: number | string
    name: string
}

export const useTripOrdersForm = () => {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const { getData, clearKey } = useGlobalStore()
    const { closeModal } = useModal("create")
    const currentTripOrder = getData<TripOrdersRow>(MANAGERS_ORDERS)
    const { parentId } = useParams({ strict: false })

    const { data: districtsData } = useGet<DistrictType[]>(
        SETTINGS_SELECTABLE_DISTRICT,
        { params: { model_name: "district" } },
    )
    const { data: clientData } = useGet<ClientType[]>(
        SETTINGS_SELECTABLE_CLIENT,
        { params: { model_name: "client" } },
    )
    const { data: paymentType } = useGet<ClientType[]>(
        SETTINGS_SELECTABLE_PAYMENT_TYPE,
        { params: { model_name: "payment-type" } },
    )
    const { data: cargoType } = useGet<ClientType[]>(
        SETTINGS_SELECTABLE_CARGO_TYPE,
        { params: { model_name: "cargo-type" } },
    )

    const form = useForm<TripOrdersRow>({
        resolver: useMemo(() => tripOrdersResolver(t), [t]),
        defaultValues: {
            loading: currentTripOrder?.loading,
            unloading: currentTripOrder?.unloading,
            trip: currentTripOrder?.trip,
            date: currentTripOrder?.date,
            type: currentTripOrder?.type,
            client: currentTripOrder?.client,
            cargo_type: currentTripOrder?.cargo_type,
            incomes: currentTripOrder?.incomes?.length
                ? currentTripOrder.incomes
                : [
                    {

                        payment_type: null,
                        amount: null,
                    },
                ],
        } as never,
    })

    const { handleSubmit, control, reset } = form

    const { fields, append, remove } = useFieldArray({
        control,
        name: "incomes",
    })

    const onSuccess = () => {
        toast.success(
            currentTripOrder?.id ? t("toast.updated") : t("toast.added"),
        )
        reset()
        clearKey(MANAGERS_ORDERS)
        closeModal()
        queryClient.refetchQueries({ queryKey: [MANAGERS_ORDERS] })
    }

    const { mutate: create, isPending: creating } = usePost({ onSuccess })
    const { mutate: update, isPending: updating } = usePatch({ onSuccess })
    const isPending = creating || updating

    const onSubmit = (data: TripOrdersRow) => {
        const formattedIncomes = data.incomes!.map((p) => {
            const payment = {
                currency: 1,
                amount: String(p.amount),
                payment_type: p.payment_type,
            }
            return payment
        })

        const formattedData = {
            loading: data.loading,
            unloading: data.unloading,
            date: data.date,
            type: data.type,
            client: data.client,
            trip: parentId,
            cargo_type: data?.cargo_type,
            incomes: formattedIncomes,
        }

        if (currentTripOrder?.id) {
            update(`${MANAGERS_ORDERS}/${currentTripOrder.id}`, formattedData)
        } else {
            create(MANAGERS_ORDERS, formattedData)
        }
    }

    return {
        control,
        handleSubmit,
        onSubmit,
        fields,
        append,
        remove,
        isPending,
        districtsData,
        clientData,
        paymentType,
        cargoType,
    }
}
