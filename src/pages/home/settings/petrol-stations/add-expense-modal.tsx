import { FormCombobox } from "@/components/form/combobox"
import { FormDatePicker } from "@/components/form/date-picker"
import FileUpload from "@/components/form/file-upload"
import { FormNumberInput } from "@/components/form/number-input"
import FormTextarea from "@/components/form/textarea"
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
import { OtherVehiclePanel } from "./add-expense-other-vehicle"
import { LAST_KEY, type FormValues, type OtherVehicleOption, type OrderOption, type TripOption, type VehicleOption } from "./add-expense-types"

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

    const closeVehiclePanel = (row: any) => {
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
        onError: (error: any) => {
            setAddError(
                error?.response?.data?.detail || t("messages.error"),
            )
        },
    })

    const { mutate: updateOtherVehicle, isPending: isUpdating } = usePatch({
        onSuccess: (row: any) => {
            toast.success(t("toast.truck_updated"))
            closeVehiclePanel(row)
        },
        onError: (error: any) => {
            const data = error?.response?.data
            setAddError(data?.number?.[0] || data?.fuel?.[0] || t("messages.error"))
        },
    })

    const { mutate: createOtherVehicle, isPending: isCreating } = usePost({
        onSuccess: (row: any) => {
            toast.success(t("toast.truck_added"))
            closeVehiclePanel(row)
        },
        onError: (error: any) => {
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
        const fields: Record<string, any> = {
            ...(isOther
                ? { other_vehicle: values.other_vehicle }
                : { vehicle: values.vehicle }),
            amount: Number(values.amount),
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

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-3 max-h-[75vh] overflow-y-auto pr-1 no-scrollbar-x">
            <section className="md:col-span-2 rounded-lg border bg-muted/20 p-4">
                <div className="grid grid-cols-1 gap-4">
                    {isOther ?
                        <OtherVehiclePanel
                            control={control}
                            otherVehicles={otherVehicles}
                            fuelUnit={fuelUnit}
                            isAdding={isAdding}
                            setIsAdding={setIsAdding}
                            newNumber={newNumber}
                            setNewNumber={setNewNumber}
                            newComment={newComment}
                            setNewComment={setNewComment}
                            newFuel={newFuel}
                            setNewFuel={setNewFuel}
                            addError={addError}
                            setAddError={setAddError}
                            editingId={editingId}
                            setEditingId={setEditingId}
                            selectedOtherVehicle={selectedOtherVehicle}
                            deleteOtherVehicle={deleteOtherVehicle}
                            updateOtherVehicle={updateOtherVehicle}
                            createOtherVehicle={createOtherVehicle}
                            isDeleting={isDeleting}
                            isUpdating={isUpdating}
                            isCreating={isCreating}
                        />
                    :   <>
                            <FormCombobox
                                required
                                control={control}
                                label={t("form.truck")}
                                name="vehicle"
                                options={vehicleOptions}
                                valueKey="id"
                                labelKey="name"
                                placeholder={t("form.truck")}
                            />
                            <FormCombobox
                                control={control}
                                label={t("form.trip_optional")}
                                name="trip"
                                options={tripOptions}
                                valueKey="id"
                                labelKey="name"
                                placeholder={
                                    vehicleId ?
                                        t("form.select_trip")
                                    :   t("form.select_vehicle_first")
                                }
                            />
                            {!!tripId && !isOther && (
                                <FormCombobox
                                    control={control}
                                    label={t("form.order_optional")}
                                    name="order"
                                    options={orderOptions}
                                    valueKey="id"
                                    labelKey="name"
                                    placeholder={
                                        orderOptions.length === 0
                                            ? t("form.no_trips_in_turnover")
                                            : t("form.select_order")
                                    }
                                />
                            )}
                        </>
                    }
                </div>
            </section>

            <section className="md:col-span-2 rounded-lg border bg-muted/20 p-4">
                <div className="grid grid-cols-1 gap-4">
                    <FormNumberInput
                        required
                        control={control}
                        label={`${t("form.quantity")} (${unitLabel})`}
                        name="quantity"
                        placeholder={`${t("form.example")}: 120.5`}
                        thousandSeparator=" "
                        decimalScale={2}
                    />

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

                    <FormDatePicker
                        fullWidth
                        control={control}
                        label={t("form.date_optional")}
                        name="paid_at"
                        placeholder={t("form.select_date")}
                        className="w-full"
                    />
                </div>
            </section>

            <section className="md:col-span-2 rounded-lg border bg-muted/20 p-4">
                <div className="grid grid-cols-1 gap-4">
                    <FormTextarea label={t("form.comment")} name="comment" methods={form} />

                    <FileUpload
                        control={control}
                        name="receipt"
                        multiple={false}
                        isPaste={true}
                        hideClearable={true}
                        label={t("form.receipt_optional")}
                    />
                </div>
            </section>

            <div className="flex justify-end mt-1">
                <Button className="min-w-32" type="submit" loading={isPending}>
                    {t("actions.save")}
                </Button>
            </div>
        </form>
    )
}

export default AddExpenseModal
