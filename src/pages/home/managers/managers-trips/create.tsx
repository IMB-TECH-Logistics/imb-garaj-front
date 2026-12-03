import { FormDatePicker } from "@/components/form/date-picker"
import { FormCombobox } from "@/components/form/combobox"
import FileUpload from "@/components/form/file-upload"
import { FormNumberInput } from "@/components/form/number-input"
import { Button } from "@/components/ui/button"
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
import { X } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import { managersTripResolver, type TripCreateOpts } from "@/lib/form-schemas/r10b"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { todayIso } from "@/lib/today-iso"
import { handleFormError } from "@/lib/show-form-errors"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"

// Trip.start_fuel / end_fuel: DecimalField(max_digits=10, decimal_places=2)
const MAX_FUEL_LITERS = 99_999_999.99

export default function CreateManagerTrips() {
    const { t } = useTranslation()
    const { id } = useParams({ strict: false })
    const { closeModal } = useModal(MANAGERS_TRIPS)
    const queryClient = useQueryClient()
    const { getData } = useGlobalStore()
    const item = getData(MANAGERS_TRIPS)
    const isEdit = !!item?.id

    const optsRef = useRef<TripCreateOpts>({ showStart: false, isEdit, startMileageLabel: "" })
    const resolver = useMemo(() => managersTripResolver(t, () => optsRef.current), [t])

    const form = useForm<any>({
        resolver,
        defaultValues: {
            ...item,
            vehicle: id,
            start: item?.start || todayIso(),
        },
    })

    const { handleSubmit, reset, control, watch, setValue } = form
    // Ochiq aylanmada haydovchi o'zgarsa: xato tuzatishmi yoki almashuvmi — so'raladi
    const [driverAsk, setDriverAsk] = useState<FormData | null>(null)
    const [handoverInfo, setHandoverInfo] = useState(false)

    const { data: startData } = useGet(MANAGERS_TRIPS_START_DATA, {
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

    const { data: driversData } = useGet(SETTINGS_DRIVERS, {
        params: { page_size: 10000 },
    })
    const drivers = useMemo(() =>
        driversData?.results?.map((d: any) => ({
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

    function onSubmit(values: any) {
        const formData = new FormData()
        formData.append("start", values.start)
        formData.append("driver", String(values.driver))
        formData.append("vehicle", String(values.vehicle))

        if (values.start_mileage != null) {
            formData.append("start_mileage", String(values.start_mileage))
        }
        if (values.start_fuel != null) {
            formData.append("start_fuel", String(values.start_fuel))
        }
        if (values.advance != null) {
            formData.append("advance", String(values.advance))
        }
        if (values.end_mileage != null) {
            formData.append("end_mileage", String(values.end_mileage))
        }
        if (values.end_fuel != null) {
            formData.append("end_fuel", String(values.end_fuel))
        }
        if (values.end != null) {
            formData.append("end", values.end)
        }

        if (values.start_mileage_image instanceof File) {
            formData.append("start_mileage_image", values.start_mileage_image)
        }
        if (values.end_mileage_image instanceof File) {
            formData.append("end_mileage_image", values.end_mileage_image)
        }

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

    return (
        <div className="max-h-[80vh] overflow-y-auto pr-2 pl-2 no-scrollbar-x">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
                <section className="md:col-span-2 rounded-lg border bg-muted/20 p-4">
                    {!isEdit && <h3 className="mb-3 text-sm font-semibold text-muted-foreground">{t("trips.create_trip.driver_and_advance")}</h3>}
                    <div className="grid grid-cols-1 gap-4">
                        <FormCombobox
                            control={control}
                            required
                            name="driver"
                            options={drivers}
                            labelKey="full_name"
                            valueKey="id"
                            label={t("form.driver")}
                        />

                        {!item?.id && (
                            <FormNumberInput
                                name="advance"
                                label={t("form.advance")}
                                control={control}
                                thousandSeparator=" "
                                decimalScale={2}
                                allowNegative={false}
                                placeholder={t("trips.create_trip.example_advance")}
                            />
                        )}
                    </div>
                </section>

                <section className="md:col-span-2 rounded-lg border bg-muted/20 p-4">
                    {!isEdit && <h3 className="mb-3 text-sm font-semibold text-muted-foreground">{t("trips.create_trip.start_section")}</h3>}
                    <div className="grid grid-cols-1 gap-4">
                        {(!IS_READY || isEdit) && (
                            <FormDatePicker
                                fullWidth
                                control={control}
                                required
                                name="start"
                                label={t("form.start_date")}
                            />
                        )}

                        <FormNumberInput
                            name="start_mileage"
                            required
                            allowNegative={false}
                            label={`${t("table.start_mileage")}${mileageDiffers ? ` (${startData.end_mileage})` : ""}`}
                            control={control}
                        />

                        {startImage ?
                            <div className="relative w-24 h-24">
                                <img
                                    src={
                                        startImage instanceof File ?
                                            URL.createObjectURL(startImage)
                                        :   startImage
                                    }
                                    className="w-24 h-24 object-cover rounded-md"
                                />
                                <button aria-label={t("actions.close")}
                                    type="button"
                                    onClick={() => removeImage("start_mileage_image")}
                                    className="absolute top-0 right-0 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center"
                                >
                                    <X width={12} />
                                </button>
                            </div>
                        : startMileage ?
                            <FileUpload
                                control={control}
                                name="start_mileage_image"
                                multiple={false}
                                isPaste={true}
                                hideClearable={true}
                            />
                        :   null}

                        <FormNumberInput
                            name="start_fuel"
                            label={`${t("trips.create_trip.fuel_liters")}${fuelDiffers ? ` (${startData.end_fuel})` : ""}`}
                            control={control}
                            decimalScale={2}
                            allowNegative={false}
                            isAllowed={({ floatValue }) => floatValue == null || floatValue <= MAX_FUEL_LITERS}
                        />
                    </div>
                </section>

                {item?.id && (
                    <section className="md:col-span-2 rounded-lg border bg-muted/20 p-4">
                        <div className="grid grid-cols-1 gap-4">
                            <FormDatePicker
                                fullWidth
                                control={control}
                                name="end"
                                label={t("form.end_date")}
                                calendarProps={minEndDate ? { disabled: { before: minEndDate } } : undefined}
                            />
                            <FormNumberInput
                                name="end_mileage"
                                required
                                allowNegative={false}
                                label={t("table.end_mileage")}
                                control={control}
                            />

                            {endImage ?
                                <div className="relative w-24 h-24">
                                    <img
                                        src={
                                            endImage instanceof File ?
                                                URL.createObjectURL(endImage)
                                            :   endImage
                                        }
                                        className="w-24 h-24 object-cover rounded-md"
                                    />
                                    <button aria-label={t("actions.close")}
                                        type="button"
                                        onClick={() =>
                                            removeImage("end_mileage_image")
                                        }
                                        className="absolute top-0 right-0 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center"
                                    >
                                        <X width={12} />
                                    </button>
                                </div>
                            : endMileage ?
                                <FileUpload
                                    control={control}
                                    name="end_mileage_image"
                                    multiple={false}
                                    isPaste={true}
                                    hideClearable={true}
                                />
                            :   null}

                            <FormNumberInput
                                name="end_fuel"
                                label={t("table.end_fuel")}
                                control={control}
                                decimalScale={2}
                                allowNegative={false}
                                isAllowed={({ floatValue }) => floatValue == null || floatValue <= MAX_FUEL_LITERS}
                            />
                        </div>
                    </section>
                )}
                <div className="flex justify-end">
                    <Button loading={isPending}>{t("actions.save")}</Button>
                </div>
            </form>
            <AlertDialog open={!!driverAsk} onOpenChange={(open) => !open && setDriverAsk(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{t("trips.driver_change.title")}</AlertDialogTitle>
                        <AlertDialogDescription>{t("trips.driver_change.description")}</AlertDialogDescription>
                    </AlertDialogHeader>
                    <div className="space-y-2">
                        <Button type="button" variant="outline" className="h-auto w-full flex-col items-start whitespace-normal py-2 text-left" onClick={confirmDriverFix}>
                            <span className="font-medium">{t("trips.driver_change.fix")}</span>
                            <span className="text-xs text-muted-foreground">{t("trips.driver_change.fix_hint")}</span>
                        </Button>
                        <Button type="button" variant="outline" className="h-auto w-full flex-col items-start whitespace-normal py-2 text-left" onClick={chooseHandover}>
                            <span className="font-medium">{t("trips.driver_change.handover")}</span>
                            <span className="text-xs text-muted-foreground">{t("trips.driver_change.handover_hint")}</span>
                        </Button>
                    </div>
                    <AlertDialogFooter>
                        <AlertDialogCancel>{t("actions.cancel")}</AlertDialogCancel>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            <AlertDialog open={handoverInfo} onOpenChange={setHandoverInfo}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{t("trips.driver_change.handover_title")}</AlertDialogTitle>
                        <AlertDialogDescription>{t("trips.driver_change.handover_text")}</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogAction onClick={() => setHandoverInfo(false)}>{t("trips.driver_change.ok")}</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
