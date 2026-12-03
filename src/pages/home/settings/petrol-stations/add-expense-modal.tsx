import { Button } from "@/components/ui/button"
import {
    MANAGERS_TRIPS,
    MANAGERS_ORDERS,
    PETROL_STATIONS_OTHER_VEHICLES,
    VEHICLES,
} from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { useGlobalStore } from "@/store/global-store"
import { useEffect, useState } from "react"
import { petrolExpenseSchema } from "@/lib/form-schemas/settings-simple"
import { dynamicResolver } from "@/lib/required-schema"
import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { formatDate } from "@/lib/format-date"
import type { ListResponse } from '@/types/others'
import { ExpenseAmountSection, ExpenseCommentSection, ExpenseVehicleSection } from "./add-expense-sections"
import { useOtherVehicleMutations } from "./use-other-vehicle-mutations"
import { emptyExpenseValues, useSaveExpense } from "./use-save-expense"
import { LAST_KEY, type FormValues, type OtherVehicleOption, type OrderOption, type TripOption, type VehicleOption } from "./add-expense-types"

const AddExpenseModal = ({ stationId }: { stationId: number }) => {
    const { t } = useTranslation()
    const fuelUnit = (fuel?: string) =>
        fuel === "methane" ?
            t("settings.petrol.unit_m3")
        :   t("settings.petrol.unit_liter")
    const { closeModal } = useModal("petrol-expense")
    const { getData, setData } = useGlobalStore()

    const last = getData<{ vehicle: number | ""; other_vehicle: number | ""; isOther: boolean }>(LAST_KEY(stationId))

    const form = useForm<FormValues>({
        resolver: dynamicResolver(() => petrolExpenseSchema(t, unitLabel)),
        defaultValues: emptyExpenseValues(last?.vehicle ?? "", last?.other_vehicle ?? ""),
    })
    const { control, handleSubmit, watch, setValue } = form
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

    const { deleteOtherVehicle, isDeleting, updateOtherVehicle, isUpdating, createOtherVehicle, isCreating } =
        useOtherVehicleMutations({
            t, setIsAdding, setEditingId, setNewNumber, setNewComment, setNewFuel, setAddError,
            refetchOtherVehicles,
            setOtherVehicle: (v) => setValue("other_vehicle", v),
        })

    const { onSubmit, isPending } = useSaveExpense({ t, stationId, isOther, form, setData, closeModal })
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
