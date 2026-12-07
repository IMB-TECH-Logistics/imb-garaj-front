import { cn } from "@/lib/utils"
import { FormDatePicker } from "@/components/form/date-picker"
import { FormNumberInput } from "@/components/form/number-input"
import { useTranslation } from "react-i18next"
import type { ReactNode } from "react"
import type { Control } from "react-hook-form"
import { IS_READY } from "@/store/ready-mode"
import type { ManagerTrips } from "@/types/managers"
import CloseDateField from "./close-date-field"
import { FinishEndImage } from "./finished-parts"

type Props = {
    control: Control<ManagerTrips>
    item: ManagerTrips | undefined
    isKassaV2: boolean
    closeDate: string
    setCloseDate: (v: string) => void
    minEndDate: Date
    fuelUnit: string
    endImage: File | string | null
    endMileage: unknown
    onRemoveImage: () => void
    gpsHint?: ReactNode | undefined
}

export function FinishTechFields({ control, item, isKassaV2, closeDate, setCloseDate, minEndDate, fuelUnit, endImage, endMileage, onRemoveImage, gpsHint }: Props) {
    const { t } = useTranslation()
    return (
        <>
                <div className={cn("grid gap-3 items-start", IS_READY ? "grid-cols-2" : "grid-cols-3")}>
                    {!IS_READY && isKassaV2 && (
                        <CloseDateField value={closeDate} onChange={setCloseDate} label={t("form.end_date")} />
                    )}
                    {!IS_READY && !isKassaV2 && (
                        <FormDatePicker
                            control={control}
                            required
                            name="end"
                            label={t("form.end_date")}
                            calendarProps={{ disabled: { before: minEndDate } }}
                        />
                    )}
                    <FormNumberInput
                        name="end_mileage"
                        required
                        label={t("table.end_mileage")}
                        control={control}
                        registerOptions={{
                            min: {
                                value: item?.start_mileage || 0,
                                message: t("trips.finish.min_end_mileage", { value: item?.start_mileage || 0 }),
                            },
                        }}
                    />
                    <FormNumberInput
                        name="end_fuel"
                        label={t("trips.finish.remaining_fuel", { unit: fuelUnit })}
                        required
                        decimalScale={2}
                        allowNegative={false}
                        control={control}
                    />
                </div>

                {gpsHint}

                <FinishEndImage endImage={endImage} endMileage={endMileage} control={control} onRemove={onRemoveImage} />

        </>
    )
}
