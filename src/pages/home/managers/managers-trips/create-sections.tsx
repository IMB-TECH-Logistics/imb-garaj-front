import type { ManagerTrips } from "@/types/managers"
import { FormDatePicker } from "@/components/form/date-picker"
import { FormCombobox } from "@/components/form/combobox"
import { FormNumberInput } from "@/components/form/number-input"
import { IS_READY } from "@/store/ready-mode"
import type { TFunction } from "i18next"
import type { Control } from "react-hook-form"
import { MAX_FUEL_LITERS, MileageImage, type TripFormValues } from "./create-parts"

type CommonProps = { t: TFunction; control: Control<TripFormValues>; isEdit: boolean; item: ManagerTrips | undefined }

export const TripDriverSection = ({ t, control, isEdit, item, drivers }: CommonProps & { drivers: unknown[] }) => (
    <section className="md:col-span-2 rounded-lg border bg-muted/20 p-4">
        {!isEdit && <h3 className="mb-3 text-sm font-semibold text-muted-foreground">{t("trips.create_trip.driver_and_advance")}</h3>}
        <div className="grid grid-cols-1 gap-4">
            <FormCombobox
                control={control}
                required
                name="driver"
                options={drivers as never}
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
)

type StartProps = CommonProps & {
    startData: { end_mileage?: number | string | null | undefined; end_fuel?: number | string | null | undefined } | undefined
    startImage: File | string | null
    startMileage: TripFormValues["start_mileage"]
    mileageDiffers: boolean
    fuelDiffers: boolean
    removeImage: (name: "start_mileage_image" | "end_mileage_image") => void
}

export const TripStartSection = ({ t, control, isEdit, startData, startImage, startMileage, mileageDiffers, fuelDiffers, removeImage }: StartProps) => (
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
                label={`${t("table.start_mileage")}${mileageDiffers ? ` (${startData?.end_mileage})` : ""}`}
                control={control}
            />

            <MileageImage
                image={startImage}
                hasMileage={startMileage}
                name="start_mileage_image"
                control={control}
                onRemove={removeImage}
            />

            <FormNumberInput
                name="start_fuel"
                label={`${t("trips.create_trip.fuel_liters")}${fuelDiffers ? ` (${startData?.end_fuel})` : ""}`}
                control={control}
                decimalScale={2}
                allowNegative={false}
                isAllowed={({ floatValue }) => floatValue == null || floatValue <= MAX_FUEL_LITERS}
            />
        </div>
    </section>
)
