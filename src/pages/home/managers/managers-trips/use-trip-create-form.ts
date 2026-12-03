import type { ListResponse } from "@/types/others"
import type { ManagerTrips } from "@/types/managers"
import { MANAGERS_TRIPS, MANAGERS_TRIPS_START_DATA, SETTINGS_DRIVERS } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { usePatch } from "@/hooks/usePatch"
import { usePost } from "@/hooks/usePost"
import { useGlobalStore } from "@/store/global-store"
import { IS_READY } from "@/store/ready-mode"
import { useQueryClient } from "@tanstack/react-query"
import { useParams } from "@tanstack/react-router"
import { startOfDay } from "date-fns"
import { useEffect, useMemo, useRef, useState } from "react"
import { managersTripResolver, type TripCreateOpts } from "@/lib/form-schemas/r10b"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import type { TFunction } from "i18next"
import { todayIso } from "@/lib/today-iso"
import { handleFormError } from "@/lib/show-form-errors"
import { buildTripFormData, type TripFormValues } from "./create-parts"

// Trip.start_fuel / end_fuel: DecimalField(max_digits=10, decimal_places=2)

export const useTripCreateForm = (t: TFunction) => {
    const { id } = useParams({ strict: false })
    const { closeModal } = useModal(MANAGERS_TRIPS)
    const queryClient = useQueryClient()
    const { getData } = useGlobalStore()
    const item = getData<ManagerTrips>(MANAGERS_TRIPS)
    const isEdit = !!item?.id

    const optsRef = useRef<TripCreateOpts>({ showStart: false, isEdit, startMileageLabel: "" })
    const resolver = useMemo(() => managersTripResolver(t, () => optsRef.current), [t])

    const form = useForm<TripFormValues>({
        resolver,
        defaultValues: {
            ...item,
            vehicle: id,
            start: item?.start || todayIso(),
        },
    })

    const { reset, control, watch, setValue } = form
    // Ochiq aylanmada haydovchi o'zgarsa: xato tuzatishmi yoki almashuvmi — so'raladi
    const [driverAsk, setDriverAsk] = useState<FormData | null>(null)
    const [handoverInfo, setHandoverInfo] = useState(false)

    const { data: startData } = useGet<{ end_mileage?: number | string | null | undefined; end_fuel?: number | string | null | undefined; end_mileage_image?: string | null | undefined }>(MANAGERS_TRIPS_START_DATA, {
        params: { vehicle_id: id },
        enabled: !isEdit && !!id,
        options: { staleTime: 0, gcTime: 0, refetchOnMount: "always" },
    })

    useEffect(() => {
        if (startData && !isEdit) {
            if (startData.end_mileage != null) {
                setValue("start_mileage", startData.end_mileage)
            }
            if (startData.end_fuel != null) {
                setValue("start_fuel", startData.end_fuel)
            }
            if (startData.end_mileage_image) {
                setValue("start_mileage_image", startData.end_mileage_image)
            }
        }
    }, [startData, isEdit, setValue])

    const { data: driversData } = useGet<ListResponse<{ id: number; first_name?: string | undefined; last_name?: string | undefined }>>(SETTINGS_DRIVERS, {
        params: { page_size: 10000 },
    })
    const drivers = useMemo(() =>
        driversData?.results?.map((d) => ({
            ...d,
            full_name: `${d.first_name} ${d.last_name || ""}`.trim(),
        })) ?? [],
        [driversData],
    )

    const startImage = watch("start_mileage_image") as File | string | null
    const endImage = watch("end_mileage_image") as File | string | null

    const startMileage = watch("start_mileage")
    const endMileage = watch("end_mileage")
    const startFuel = watch("start_fuel")
    const startValue = watch("start")
    const minEndDate = startValue ? startOfDay(new Date(startValue)) : undefined

    const mileageDiffers = !isEdit && startData?.end_mileage != null && Number(startMileage) !== Number(startData.end_mileage)
    const fuelDiffers = !isEdit && startData?.end_fuel != null && Number(startFuel) !== Number(startData.end_fuel)
    optsRef.current = {
        showStart: !IS_READY || isEdit,
        isEdit: !!item?.id,
        startMileageLabel: `${t("table.start_mileage")}${mileageDiffers ? ` (${startData.end_mileage})` : ""}`,
    }

    function removeImage(name: "start_mileage_image" | "end_mileage_image") {
        setValue(name, null)
    }

    function onSuccess() {
        queryClient.invalidateQueries({ queryKey: [MANAGERS_TRIPS] })
        toast.success(
            item?.id ?
                t("messages.success_edit")
            :   t("messages.success_add"),
        )
        closeModal()
        reset()
    }

    const { mutate: createTrip, isPending: isCreating } = usePost(
        { onSuccess, onError: (e: unknown) => handleFormError(e, form) },
    )
    const { mutate: editTrip, isPending: isEditing } = usePatch(
        { onSuccess, onError: (e: unknown) => handleFormError(e, form) },
    )

    function onSubmit(values: TripFormValues) {
        const formData = buildTripFormData(values)

        if (values?.id) {
            const driverChanged = item?.driver != null && String(values.driver) !== String(item.driver)
            if (driverChanged) {
                setDriverAsk(formData)
                return
            }
            editTrip(`${MANAGERS_TRIPS}/${values.id}`, formData)
        } else {
            createTrip(MANAGERS_TRIPS, formData)
        }
    }

    const isPending = isCreating || isEditing

    function confirmDriverFix() {
        if (!driverAsk || !item?.id) return
        driverAsk.set("driver_change", "fix")
        driverAsk.set("start", String(item.start))
        editTrip(`${MANAGERS_TRIPS}/${item.id}`, driverAsk)
        setDriverAsk(null)
    }

    function chooseHandover() {
        setDriverAsk(null)
        setValue("driver", item?.driver)
        setHandoverInfo(true)
    }

    return {
        item, isEdit, form, control, watch, setValue, drivers, startData,
        startImage, endImage, startMileage, endMileage, minEndDate, mileageDiffers, fuelDiffers,
        removeImage, onSubmit, isPending, driverAsk, setDriverAsk, handoverInfo, setHandoverInfo, confirmDriverFix, chooseHandover,
    }
}
