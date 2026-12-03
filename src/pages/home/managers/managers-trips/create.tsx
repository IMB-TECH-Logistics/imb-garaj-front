import { Button } from "@/components/ui/button"
import { useTranslation } from "react-i18next"
import { DriverChangeDialogs, TripEndSection } from "./create-parts"
import { TripDriverSection, TripStartSection } from "./create-sections"
import { useTripCreateForm } from "./use-trip-create-form"

export default function CreateManagerTrips() {
    const { t } = useTranslation()
    const {
        item, isEdit, form, control, drivers, startData, startImage, endImage, startMileage, endMileage, minEndDate,
        mileageDiffers, fuelDiffers, removeImage, onSubmit, isPending,
        driverAsk, setDriverAsk, handoverInfo, setHandoverInfo, confirmDriverFix, chooseHandover,
    } = useTripCreateForm(t)

    return (
        <div className="max-h-[80vh] overflow-y-auto pr-2 pl-2 no-scrollbar-x">
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
                <TripDriverSection t={t} control={control} isEdit={isEdit} item={item} drivers={drivers} />
                <TripStartSection
                    t={t} control={control} isEdit={isEdit} item={item} startData={startData} startImage={startImage}
                    startMileage={startMileage} mileageDiffers={mileageDiffers} fuelDiffers={fuelDiffers} removeImage={removeImage}
                />

                {item?.id && (
                    <TripEndSection control={control} minEndDate={minEndDate} endImage={endImage} endMileage={endMileage} removeImage={removeImage} />
                )}
                <div className="flex justify-end">
                    <Button loading={isPending}>{t("actions.save")}</Button>
                </div>
            </form>
            <DriverChangeDialogs {...{ driverAsk, setDriverAsk, handoverInfo, setHandoverInfo, confirmDriverFix, chooseHandover }} />
        </div>
    )
}
