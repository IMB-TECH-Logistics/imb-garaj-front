import type { Control } from "react-hook-form"
import { X } from "lucide-react"
import { useTranslation } from "react-i18next"
import { FormDatePicker } from "@/components/form/date-picker"
import FileUpload from "@/components/form/file-upload"
import { FormNumberInput } from "@/components/form/number-input"
import { Button } from "@/components/ui/button"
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

export const MAX_FUEL_LITERS = 99_999_999.99

type MileageImageName = "start_mileage_image" | "end_mileage_image"

type NumLike = number | string | null | undefined

/** Reys (aylanma) yaratish/tahrirlash formasi qiymatlari (useForm<TripFormValues>). Resolver dinamik, shuning uchun tur qo'lda. */
export type TripFormValues = {
    id?: number | undefined
    driver: NumLike
    vehicle: NumLike
    start: string
    end?: string | null | undefined
    advance?: NumLike | undefined
    start_mileage?: NumLike | undefined
    start_fuel?: NumLike | undefined
    end_mileage?: NumLike | undefined
    end_fuel?: NumLike | undefined
    start_mileage_image?: File | string | null | undefined
    end_mileage_image?: File | string | null | undefined
}

export function buildTripFormData(values: TripFormValues) {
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
            formData.append("end", String(values.end))
        }

        if (values.start_mileage_image instanceof File) {
            formData.append("start_mileage_image", values.start_mileage_image)
        }
        if (values.end_mileage_image instanceof File) {
            formData.append("end_mileage_image", values.end_mileage_image)
        }
    return formData
}

export function MileageImage({ image, hasMileage, name, control, onRemove }: {
    image: File | string | null
    hasMileage: NumLike
    name: MileageImageName
    control: Control<TripFormValues>
    onRemove: (name: MileageImageName) => void
}) {
    const { t } = useTranslation()
    return (
        <>
            {image ?
                <div className="relative w-24 h-24">
                    <img
                        src={
                            image instanceof File ?
                                URL.createObjectURL(image)
                            :   image
                        }
                        className="w-24 h-24 object-cover rounded-md"
                    />
                    <button aria-label={t("actions.close")}
                        type="button"
                        onClick={() => onRemove(name)}
                        className="absolute top-0 right-0 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center"
                    >
                        <X width={12} />
                    </button>
                </div>
            : hasMileage ?
                <FileUpload
                    control={control}
                    name={name}
                    multiple={false}
                    isPaste={true}
                    hideClearable={true}
                />
            :   null}
        </>
    )
}

export function TripEndSection({ control, minEndDate, endImage, endMileage, removeImage }: {
    control: Control<TripFormValues>
    minEndDate: Date | undefined
    endImage: File | string | null
    endMileage: NumLike
    removeImage: (name: MileageImageName) => void
}) {
    const { t } = useTranslation()
    return (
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

    <MileageImage
        image={endImage}
        hasMileage={endMileage}
        name="end_mileage_image"
        control={control}
        onRemove={removeImage}
    />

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
    )
}

export function DriverChangeDialogs({ driverAsk, setDriverAsk, handoverInfo, setHandoverInfo, confirmDriverFix, chooseHandover }: {
    driverAsk: FormData | null
    setDriverAsk: (v: FormData | null) => void
    handoverInfo: boolean
    setHandoverInfo: (v: boolean) => void
    confirmDriverFix: () => void
    chooseHandover: () => void
}) {
    const { t } = useTranslation()
    return (
        <>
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
        </>
    )
}
