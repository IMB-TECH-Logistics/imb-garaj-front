import FormInput from "@/components/form/input"
import { FormNumberInput } from "@/components/form/number-input"
import { FormCombobox } from "@/components/form/combobox"
import { FormDatePicker } from "@/components/form/date-picker"
import { MIN_VEHICLE_YEAR } from "@/lib/form-schemas/settings-simple"
import type { Control, FieldValues, UseFormReturn } from "react-hook-form"
import { useTranslation } from "react-i18next"

type Item = { id: number; name: string; type: string }

const STATUS_OPTIONS = [
    { value: 1, label: "status.loaded" },
    { value: 2, label: "status.empty" },
    { value: 3, label: "status.repair" },
]

export const VehicleMainSection = ({
    form,
    control,
    truckTypes,
    truckModels,
    FUEL_OPTIONS,
    consumptionLabel,
}: {
    form: UseFormReturn<FieldValues>
    control: Control<FieldValues>
    truckTypes: Item[]
    truckModels: Item[]
    FUEL_OPTIONS: { value: string; label: string }[]
    consumptionLabel: string
}) => {
    const { t } = useTranslation()
    return (
                <section className="md:col-span-2 rounded-lg border bg-muted/20 p-4">
                    <h3 className="mb-3 text-sm font-semibold text-muted-foreground">{t("form.vehicle")}</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormInput
                        required
                        name="truck_number"
                        label={t("form.vehicle_number")}
                        methods={form}
                    />

                    <FormCombobox
                        required
                        name="truck_type"
                        label={t("form.vehicle_type")}
                        options={truckTypes}
                        control={control}
                        labelKey="name"
                        valueKey="id"
                    />

                    <FormCombobox
                        name="truck_model"
                        label={t("form.truck_model")}
                        options={truckModels}
                        control={control}
                        labelKey="name"
                        valueKey="id"
                    />

                    <FormNumberInput
                        name="year"
                        label={t("form.year")}
                        control={control}
                        decimalScale={0}
                        thousandSeparator={""}
                        isAllowed={({ floatValue }) =>
                            floatValue === undefined || floatValue <= 2100
                        }
                        registerOptions={{
                            validate: (v: string | number) => {
                                if (v === "" || v === null || v === undefined) return true
                                const maxYear = new Date().getFullYear() + 1
                                const year = Number(v)
                                return (year >= MIN_VEHICLE_YEAR && year <= maxYear) ||
                                    t("settings.vehicles.year_range", {
                                        min: MIN_VEHICLE_YEAR,
                                        max: maxYear,
                                    })
                            },
                        }}
                    />

                    <FormCombobox
                        name="fuel"
                        label={t("form.fuel_type")}
                        options={FUEL_OPTIONS}
                        control={control}
                        labelKey="label"
                        valueKey="value"
                    />

                    <FormNumberInput
                        name="consumption"
                        label={consumptionLabel}
                        control={control}
                        decimalScale={1}
                        allowNegative={false}
                    />
                    </div>
                </section>
    )
}

export const VehicleDriverSection = ({
    control,
    drivers,
}: {
    control: Control<FieldValues>
    drivers: { id: number; first_name?: string | undefined; last_name?: string | undefined }[]
}) => {
    const { t } = useTranslation()
    return (
                <section className="md:col-span-2 rounded-lg border bg-muted/20 p-4">
                    <h3 className="mb-3 text-sm font-semibold text-muted-foreground">{t("settings.vehicles.section_driver_status")}</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormCombobox
                        name="driver"
                        label={t("form.driver")}
                        options={drivers}
                        control={control}
                        labelKey="first_name"
                        valueKey="id"
                    />

                    <FormCombobox
                        name="status"
                        label={t("table.status")}
                        options={STATUS_OPTIONS.map((o) => ({ ...o, label: t(o.label) }))}
                        control={control}
                        labelKey="label"
                        valueKey="value"
                    />
                    </div>
                </section>
    )
}

export const VehicleOwnerSection = ({
    form,
    control,
    ownerOptions,
}: {
    form: UseFormReturn<FieldValues>
    control: Control<FieldValues>
    ownerOptions: { id: number; full_name: string }[]
}) => {
    const { t } = useTranslation()
    return (
                <section className="md:col-span-2 rounded-lg border bg-muted/20 p-4">
                    <h3 className="mb-3 text-sm font-semibold text-muted-foreground">{t("settings.vehicles.section_owner_docs")}</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormCombobox
                        name="owner"
                        label={t("form.owner")}
                        options={ownerOptions}
                        control={control}
                        labelKey="full_name"
                        valueKey="id"
                    />

                    <FormNumberInput
                        name="stir"
                        label={t("form.tax_id")}
                        control={control}
                        thousandSeparator=""
                        decimalScale={0}
                        maxLength={14}
                        registerOptions={{
                            validate: (v: string) => {
                                if (!v) return true
                                if (!/^\d+$/.test(v)) return t("validation.numbers_only")
                                if (v.length !== 9 && v.length !== 14) return t("settings.vehicles.stir_len")
                                return true
                            },
                        }}
                    />

                    <FormInput
                        name="truck_passport"
                        label={t("form.tech_passport")}
                        methods={form}
                    />

                    <FormDatePicker
                        name="registered_date"
                        label={t("form.registration_date")}
                        control={control}
                        fullWidth
                    />
                    </div>
                </section>
    )
}
