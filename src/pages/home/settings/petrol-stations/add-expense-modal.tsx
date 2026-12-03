import { moneyPayload } from "@/lib/money-payload"
import { Button } from "@/components/ui/button"
import {
    MANAGERS_TRIPS,
    MANAGERS_ORDERS,
    PETROL_STATIONS_OTHER_VEHICLES,
    SETTINGS_PETROL_STATIONS,
    VEHICLES,
} from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { useDelete } from "@/hooks/useDelete"
import { usePatch } from "@/hooks/usePatch"
import { usePost } from "@/hooks/usePost"
import { useGlobalStore } from "@/store/global-store"
import { useQueryClient } from "@tanstack/react-query"
import { useEffect, useState } from "react"
import { petrolExpenseSchema } from "@/lib/form-schemas/settings-simple"
import { dynamicResolver } from "@/lib/required-schema"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { formatDate } from "@/lib/format-date"
import type { ListResponse } from '@/types/others'
import { ExpenseAmountSection, ExpenseCommentSection, ExpenseVehicleSection } from "./add-expense-sections"
import { LAST_KEY, type FormValues, type OtherVehicleOption, type OrderOption, type TripOption, type VehicleOption } from "./add-expense-types"
import type { AxiosError } from "axios"

type VehicleApiError = AxiosError<{ detail?: string | undefined; number?: string[] | undefined; fuel?: string[] | undefined }>

const AddExpenseModal = ({ stationId }: { stationId: number }) => {
    const { t } = useTranslation()
    const fuelUnit = (fuel?: string) =>
        fuel === "methane" ?
            t("settings.petrol.unit_m3")
        :   t("settings.petrol.unit_liter")
    const queryClient = useQueryClient()
    const { closeModal } = useModal("petrol-expense")
    const { getData, setData } = useGlobalStore()

    const last = getData<{ vehicle: number | ""; other_vehicle: number | ""; isOther: boolean }>(LAST_KEY(stationId))

    const form = useForm<FormValues>({
        resolver: dynamicResolver(() => petrolExpenseSchema(t, unitLabel)),
        defaultValues: {
            vehicle: last?.vehicle ?? "",
            other_vehicle: last?.other_vehicle ?? "",
            amount: "",
            quantity: "",
            comment: "",
            trip: "",
            order: "",
            receipt: null,
            paid_at: null,
        },
    })
    const { control, handleSubmit, watch, reset, setValue } = form
    const vehicleId = watch("vehicle")
    const tripId = watch("trip")

    const { data: vehiclesData } = useGet<ListResponse<VehicleOption>>(
        VEHICLES,
        { params: { page_size: 10000 } },
    )
    const { data: otherVehicles, refetch: refetchOtherVehicles } =
        useGet<OtherVehicleOption[]>(PETROL_STATIONS_OTHER_VEHICLES)

    const isOther = false
    const [isAdding, setIsAdding] = useState(false)
    const [newNumber, setNewNumber] = useState("")
    const [newComment, setNewComment] = useState("")
    const [newFuel, setNewFuel] = useState<"methane" | "diesel">("methane")
    const [addError, setAddError] = useState("")
    // Set while an existing car is being corrected; the same panel serves
    // both jobs so a wrong fuel type is fixed where it was chosen.
    const [editingId, setEditingId] = useState<number | null>(null)
    const vehicleOptions = (vehiclesData?.results ?? []).map((v) => ({
        id: v.id,
        name: `${v.truck_number} (${fuelUnit(v.fuel)})`,
    }))
    const selectedVehicle = vehiclesData?.results?.find(
        (v) => v.id === vehicleId,
    )
    const otherVehicleId = watch("other_vehicle")
    const selectedOtherVehicle = otherVehicles?.find(
        (v) => v.id === otherVehicleId,
    )
    // Methane is sold by the cubic metre and diesel by the litre; the label
    // follows whichever vehicle is actually selected.
    const unitLabel = fuelUnit(
        isOther ? selectedOtherVehicle?.fuel : selectedVehicle?.fuel,
    )

    const { data: tripsData } = useGet<ListResponse<TripOption>>(
        MANAGERS_TRIPS,
        {
            params: { vehicle: vehicleId, page_size: 10000 },
            enabled: !!vehicleId && !isOther,
        },
    )
    const tripOptions = (tripsData?.results ?? []).map((trip) => ({
        id: trip.id,
        name: `${trip.start ? formatDate(trip.start) : "??"} — ${trip.driver_name ?? t("settings.petrol.no_driver")}`,
    }))

    const { data: ordersData } = useGet<ListResponse<OrderOption>>(
        MANAGERS_ORDERS,
        {
            params: { trip: tripId, page_size: 10000 },
            enabled: !!tripId && !isOther,
        },
    )
    const orderOptions = (ordersData?.results ?? []).map((o) => ({
        id: o.id,
        name: `${o.loading_name ?? "?"} → ${o.unloading_name ?? "?"}`,
    }))

    useEffect(() => {
        setValue("trip", "")
        setValue("order", "")
    }, [vehicleId, setValue])

    useEffect(() => {
        setValue("order", "")
    }, [tripId, setValue])

    const closeVehiclePanel = (row: { id: number }) => {
        setIsAdding(false)
        setEditingId(null)
        setNewNumber("")
        setNewComment("")
        setNewFuel("methane")
        setAddError("")
        refetchOtherVehicles().then(() => setValue("other_vehicle", row.id))
    }

    const { mutate: deleteOtherVehicle, isPending: isDeleting } = useDelete({
        onSuccess: () => {
            toast.success(t("toast.truck_deleted"))
            setIsAdding(false)
            setEditingId(null)
            setAddError("")
            refetchOtherVehicles().then(() => setValue("other_vehicle", ""))
        },
        onError: (error: VehicleApiError) => {
            setAddError(
                error?.response?.data?.detail || t("messages.error"),
            )
        },
    })

    const { mutate: updateOtherVehicle, isPending: isUpdating } = usePatch({
        onSuccess: (row: { id: number }) => {
            toast.success(t("toast.truck_updated"))
            closeVehiclePanel(row)
        },
        onError: (error: VehicleApiError) => {
            const data = error?.response?.data
            setAddError(data?.number?.[0] || data?.fuel?.[0] || t("messages.error"))
        },
    })

    const { mutate: createOtherVehicle, isPending: isCreating } = usePost({
        onSuccess: (row: { id: number }) => {
            toast.success(t("toast.truck_added"))
            closeVehiclePanel(row)
        },
        onError: (error: VehicleApiError) => {
            setAddError(error?.response?.data?.number?.[0] || t("messages.error"))
        },
    })

    const { mutate, isPending } = usePost({
        onSuccess: () => {
            toast.success(t("toast.expense_added"))
            const current = form.getValues()
            setData(LAST_KEY(stationId), {
                vehicle: current.vehicle,
                other_vehicle: current.other_vehicle,
                isOther,
            })
            reset({
                vehicle: current.vehicle,
                other_vehicle: current.other_vehicle,
                amount: "",
                quantity: "",
                comment: "",
                trip: "",
                order: "",
                receipt: null,
                paid_at: null,
            })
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

        if (values.receipt instanceof File) {
            const formData = new FormData()
            Object.entries(fields).forEach(([key, value]) => {
                if (value === null || value === undefined) return
                formData.append(key, String(value))
            })
            formData.append("receipt", values.receipt)
            mutate(`${SETTINGS_PETROL_STATIONS}/${stationId}/expense`, formData)
        } else {
            mutate(`${SETTINGS_PETROL_STATIONS}/${stationId}/expense`, fields)
        }
    }
    const panelProps = {
        control,
        otherVehicles,
        fuelUnit,
        isAdding,
        setIsAdding,
        newNumber,
        setNewNumber,
        newComment,
        setNewComment,
        newFuel,
        setNewFuel,
        addError,
        setAddError,
        editingId,
        setEditingId,
        selectedOtherVehicle,
        deleteOtherVehicle,
        updateOtherVehicle,
        createOtherVehicle,
        isDeleting,
        isUpdating,
        isCreating,
    }

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-3 max-h-[75vh] overflow-y-auto pr-1 no-scrollbar-x">
            <ExpenseVehicleSection
                control={control}
                isOther={isOther}
                panelProps={panelProps}
                vehicleOptions={vehicleOptions}
                tripOptions={tripOptions}
                orderOptions={orderOptions}
                vehicleId={vehicleId}
                tripId={tripId}
            />
            <ExpenseAmountSection control={control} unitLabel={unitLabel} />
            <ExpenseCommentSection control={control} form={form} />

            <div className="flex justify-end mt-1">
                <Button className="min-w-32" type="submit" loading={isPending}>
                    {t("actions.save")}
                </Button>
            </div>
        </form>
    )
}

export default AddExpenseModal
