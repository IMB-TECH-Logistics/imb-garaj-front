import { FormCombobox } from "@/components/form/combobox"
import { FormDateTimePicker } from "@/components/form/form-datetime-picker"
import { useTranslation } from "react-i18next"
import { useHasAction } from "@/constants/useUser"
import PriceDiff from "./price-diff"
import type { Control, UseFormReturn, UseFormSetValue, UseFormWatch } from "react-hook-form"
import type { ReysFormValues } from "./create-reys-defaults"
import type { LogisticsLocked, Option, Pick1 } from "./create-reys-fields"
import { ReysCityFields, ReysCommonFields, ReysRouteFields } from "./create-reys-fields"
import type { TripOrdersRow } from '@/types/trip'
import type { TripDateRange } from "@/lib/reys-date-range"

export type ReysTripInfoSectionProps = {
    tripRange?: TripDateRange | undefined
    control: Control<ReysFormValues>
    form: UseFormReturn<ReysFormValues>
    setValue: UseFormSetValue<ReysFormValues>
    watch: UseFormWatch<ReysFormValues>
    isLogisticsOrder: boolean
    currentTripOrder?: TripOrdersRow | undefined
    isReysActivity: boolean
    isCityOnlyActivity: boolean
    isGarajOrTamirActivity: boolean
    isNaqd: boolean
    isDraft: boolean
    clientsData: Option[]
    loadsData: Option[]
    unloadsData: Option[]
    logisticsLocked: LogisticsLocked
    loadingValue: Pick1
    unloadingValue: Pick1
    activityValue: string
    cargoTypesData: Option[]
    driverOptions: Option[]
    trailerOptions: Option[]
    directionOptions: Option[]
    ACTIVITY_OPTIONS_TRANSLATED: Option[]
    STATUS_OPTIONS: Option[]
}

export function ReysTripInfoSection(p: ReysTripInfoSectionProps) {
    const { t } = useTranslation()
    // G-104: ruxsatsizga mavjud prastoy buyurtma tahririda oylik maydoni ko'rsatilmaydi (soxta sukut summa o'rniga)
    const seeSalary = useHasAction("driver_salary_amounts_view")
    const hideIdleFee = !seeSalary && !!p.currentTripOrder?.id && Number(p.currentTripOrder.activity) === 4
    const { tripRange, control, form, setValue, watch, isLogisticsOrder, currentTripOrder, isReysActivity, isCityOnlyActivity, isGarajOrTamirActivity, isNaqd, isDraft, clientsData, loadsData, unloadsData, logisticsLocked, loadingValue, unloadingValue, activityValue, cargoTypesData, driverOptions, trailerOptions, directionOptions, ACTIVITY_OPTIONS_TRANSLATED, STATUS_OPTIONS } = p
    return (
                <section className="md:col-span-2 rounded-lg border bg-muted/20 p-4">
                    <h3 className="mb-3 text-sm font-semibold text-muted-foreground">{t("trips.create_reys.trip_info")}</h3>
                    <div className="grid grid-cols-1 gap-4">
                        <FormCombobox
                            required
                            hideError={false}
                            label={t("table.status")}
                            name="activity"
                            control={control}
                            options={ACTIVITY_OPTIONS_TRANSLATED}
                            valueKey="id"
                            labelKey="name"
                            placeholder={t("table.status")}
                            addButtonProps={{ disabled: isLogisticsOrder }}
                        />
                        {isLogisticsOrder && (
                            <p className="text-xs text-muted-foreground">
                                Integratsiyadan kelgan buyurtma: buyurtma
                                ma'lumotlari tahrirlanmaydi.
                            </p>
                        )}

                        {isReysActivity && (
                            <ReysRouteFields
                                methods={form}
                                points={!isLogisticsOrder}
                                pointsRequired={!currentTripOrder?.id}
                                control={control}
                                isNaqd={isNaqd}
                                setValue={setValue}
                                watch={watch}
                                clientsData={clientsData ?? []}
                                loadsData={loadsData}
                                unloadsData={unloadsData}
                                logisticsLocked={logisticsLocked}
                                loadingValue={loadingValue}
                            />
                        )}

                        {isCityOnlyActivity && (
                            <ReysCityFields control={control} loadsData={loadsData} activityValue={activityValue} hideIdleFee={hideIdleFee} />
                        )}

                        <ReysCommonFields
                            tripRange={tripRange}
                            control={control}
                            isReysActivity={isReysActivity}
                            cargoTypesData={cargoTypesData}
                            driverOptions={driverOptions}
                            trailerOptions={trailerOptions}
                            logisticsLocked={logisticsLocked}
                            loadingValue={loadingValue}
                            unloadingValue={unloadingValue}
                        />


                        {isReysActivity && !isNaqd && directionOptions.length > 0 && (
                            <FormCombobox
                                label={t("form.direction")}
                                name="direction"
                                control={control}
                                options={directionOptions}
                                valueKey="id"
                                labelKey="name"
                                placeholder={t("form.direction")}
                            />
                        )}

                        {currentTripOrder?.id && <PriceDiff order={currentTripOrder} />}

                        {/* <NaqdAmountField methods={form} matchedDirection={matchedDirection} /> */}

                        {isGarajOrTamirActivity && (
                            <>
                                <FormDateTimePicker
                                    required
                                    control={control}
                                    name="started_at"
                                    label={t("table.start_time")}
                                    addButtonProps={{ className: "w-full justify-start text-left font-normal" }}
                                />
                                <FormDateTimePicker
                                    control={control}
                                    name="finished_at"
                                    label={t("table.end_time")}
                                    addButtonProps={{ className: "w-full justify-start text-left font-normal" }}
                                />
                            </>
                        )}

                        {currentTripOrder?.id && !isDraft && !isGarajOrTamirActivity && (
                            <FormCombobox
                                label={t("table.status")}
                                name="status"
                                control={control}
                                options={STATUS_OPTIONS}
                                valueKey="id"
                                labelKey="name"
                                placeholder={t("table.status")}
                                addButtonProps={{ disabled: isLogisticsOrder }}
                            />
                        )}
                    </div>
                </section>
    )
}
