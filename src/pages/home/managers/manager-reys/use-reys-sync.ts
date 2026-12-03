import { useEffect, useRef } from "react"
import type { UseFormReturn, UseFormSetValue } from "react-hook-form"
import { isNaqdPaymentTypeName } from "./payment-fields"
import type { ReysFormValues } from "./create-reys-defaults"
import type { useReysDirections } from "./use-reys-directions"
import type { useReysLookups } from "./use-create-reys"
import type { TripOrdersRow } from '@/types/trip'

type Lookups = ReturnType<typeof useReysLookups>

/** Yangi reysda haydovchi va tirkama raqamini reys ma'lumotidan to'ldiradi. */
export const useReysTripPrefill = (
    form: UseFormReturn<ReysFormValues>,
    setValue: UseFormSetValue<ReysFormValues>,
    currentTripOrder: TripOrdersRow | undefined,
    { tripData, managerVehicles }: Pick<Lookups, "tripData" | "managerVehicles">,
) => {
    useEffect(() => {
        if (currentTripOrder?.id || !tripData) return
        if (!form.getValues("driver") && tripData.driver) setValue("driver", tripData.driver)
        if (!form.getValues("trailer_number") && tripData.vehicle) {
            const trailer = managerVehicles?.results?.find((v) => v.id === tripData.vehicle)?.trailer_number
            if (trailer) setValue("trailer_number", trailer)
        }
    }, [tripData, managerVehicles, currentTripOrder?.id, form, setValue])
}

/** Mavjud buyurtma to'lov turi naqd bo'lsa is_naqd ni yoqadi. */
export const useReysNaqdSync = (
    setValue: UseFormSetValue<ReysFormValues>,
    currentTripOrder: TripOrdersRow | undefined,
    paymentTypesData: Lookups["paymentTypesData"],
) => {
    const existingPayment = currentTripOrder?.payments?.[0]

    useEffect(() => {
        if (!currentTripOrder?.id) return
        const existingPtId =
            existingPayment?.payment_type ??
            (currentTripOrder?.payment_type as number | undefined)
        if (!existingPtId) return
        const pt = paymentTypesData?.results?.find(
            (p) => p.id === Number(existingPtId),
        )
        if (pt && isNaqdPaymentTypeName(pt.name)) {
            setValue("is_naqd", true)
        }
    }, [
        paymentTypesData,
        currentTripOrder?.id,
        existingPayment?.payment_type,
        currentTripOrder?.payment_type,
        setValue,
    ])
}

/** Yo'nalishni oldindan to'ldirish va yuklash/tushirish o'zgarganda bog'liq maydonlarni tozalash. */
export const useReysDirectionSync = (
    setValue: UseFormSetValue<ReysFormValues>,
    currentTripOrder: TripOrdersRow | undefined,
    directions: ReturnType<typeof useReysDirections>["directions"],
    loadingValue: ReysFormValues["loading"],
    unloadingValue: ReysFormValues["unloading"],
) => {
    const directionPrefilledRef = useRef(false)
    const prevLoadingRef = useRef(loadingValue)
    const prevUnloadingRef = useRef(unloadingValue)

    useEffect(() => {
        if (directionPrefilledRef.current) return
        if (!directions.length) return
        const dirId = currentTripOrder?.direction
        if (!dirId) return
        const dir = directions.find((d) => d.id === Number(dirId))
        if (!dir) return
        setValue("loading", dir.load)
        setValue("unloading", dir.unload)
        setValue("cargo_type", dir.cargo_type)
        prevLoadingRef.current = dir.load
        prevUnloadingRef.current = dir.unload
        directionPrefilledRef.current = true
    }, [directions, currentTripOrder?.direction, setValue])

    useEffect(() => {
        if (prevLoadingRef.current !== loadingValue) {
            setValue("unloading", null)
            setValue("cargo_type", null)
            prevLoadingRef.current = loadingValue
        }
    }, [loadingValue, setValue])

    useEffect(() => {
        if (prevUnloadingRef.current !== unloadingValue) {
            setValue("cargo_type", null)
            prevUnloadingRef.current = unloadingValue
        }
    }, [unloadingValue, setValue])
}
