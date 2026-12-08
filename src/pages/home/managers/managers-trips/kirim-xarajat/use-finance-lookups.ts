import { useEffect, useMemo } from "react"
import type { UseFormReturn } from "react-hook-form"
import { formatDate } from "@/lib/format-date"
import { useGet } from "@/hooks/useGet"
import { DRIVER_SALARIES, MANAGERS_ORDERS, SETTINGS_REGIONS, SETTINTS_PAYMENT_TYPE } from "@/constants/api-endpoints"
import type { ListResponse } from "@/types/others"
import type { FinanceFormValues } from "./add-finance-parts"

/** AddFinanceForm so'rovlari va avto-to'ldirish effektlari (asl tartib saqlangan). */
export function useFinanceLookups({ form, isEdit, defaultPaymentMethod, showOrderSelect, tripId, isSalaryExpense }: {
    form: UseFormReturn<FinanceFormValues>
    isEdit: boolean
    defaultPaymentMethod: number | undefined
    showOrderSelect: boolean
    tripId: number | undefined
    isSalaryExpense: boolean
}) {
    const { watch, setValue } = form
    const { data: paymentTypes } = useGet<ListResponse<{ id: number; name: string; method?: number | undefined }>>(SETTINTS_PAYMENT_TYPE, {
        params: { page_size: 1000000 },
    })
    useEffect(() => {
        if (isEdit || !defaultPaymentMethod) return
        const list = (paymentTypes?.results ?? paymentTypes ?? []) as unknown as { id: number; method?: number | undefined }[]
        const match = Array.isArray(list) ? list.find((x) => x.method === defaultPaymentMethod) : undefined
        if (match) setValue("payment_type", match.id)
    }, [paymentTypes, defaultPaymentMethod, isEdit, setValue])

    const { data: ordersData } = useGet<ListResponse<{ id: number; loading: number; unloading: number; loading_name: string; unloading_name: string; date?: string | undefined }>>(
        MANAGERS_ORDERS,
        { params: { trip: tripId, page_size: 10000 }, enabled: showOrderSelect && !!tripId },
    )
    const orderOptions = useMemo(() =>
        (ordersData?.results ?? []).map((o) => ({
            ...o,
            label: `${o.date ? `${formatDate(o.date)} · ` : ""}${o.loading_name} → ${o.unloading_name}`,
        })),
        [ordersData],
    )

    const selectedOrderId = watch("order")
    const fromRegion = watch("from_region")
    const toRegion = watch("to_region")
    const deductFromBalance = watch("deduct_from_balance")

    useEffect(() => {
        if (!isSalaryExpense || isEdit) return
        const ord = ordersData?.results?.find((o) => Number(o.id) === Number(selectedOrderId))
        if (ord) {
            setValue("from_region", ord.loading)
            setValue("to_region", ord.unloading)
        }
    }, [isSalaryExpense, isEdit, selectedOrderId, ordersData, setValue])

    const { data: salaryLookup } = useGet<ListResponse<{ current_amount?: { amount?: number | string | undefined } | undefined }>>(
        DRIVER_SALARIES,
        {
            params: {
                from_region: fromRegion || undefined,
                to_region: toRegion || undefined,
                cargo_type__isnull: true, // G-68: faqat yo'nalish tarifi (yuk turili yozuvlar hisobga olinmaydi)
                page_size: 1,
            },
            enabled: isSalaryExpense && !!fromRegion && !!toRegion,
        },
    )

    useEffect(() => {
        if (!isSalaryExpense || isEdit) return
        const cfg = salaryLookup?.results?.[0]
        const amt = cfg?.current_amount?.amount
        if (amt != null) {
            setValue("amount", amt)
        }
    }, [isSalaryExpense, isEdit, salaryLookup, setValue])

    const { data: regionsData } = useGet<ListResponse<{ id: number; name: string }>>(
        SETTINGS_REGIONS,
        { params: { page_size: 10000 }, enabled: isSalaryExpense },
    )
    const regionOptions = regionsData?.results ?? []

    useEffect(() => {
        if (!isSalaryExpense || isEdit) return
        const targetMethod = deductFromBalance ? 1 : 3
        const match = paymentTypes?.results?.find(
            (p) => p.method === targetMethod,
        )
        if (match) setValue("payment_type", match.id)
    }, [isSalaryExpense, isEdit, deductFromBalance, paymentTypes, setValue])

    return { paymentTypes, orderOptions, regionOptions, salaryLookup, fromRegion, toRegion, deductFromBalance }
}
