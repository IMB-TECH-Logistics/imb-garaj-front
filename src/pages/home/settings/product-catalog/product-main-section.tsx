import { FormCombobox } from "@/components/form/combobox"
import FormInput from "@/components/form/input"
import { FormNumberInput } from "@/components/form/number-input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import type { WhUnit } from "@/pages/home/ombor/types"
import { Controller } from "react-hook-form"
import type { Control, UseFormReturn } from "react-hook-form"
import { useTranslation } from "react-i18next"
import type { FormValues } from "./use-product-form"

export const ProductMainSection = ({ form, control, units, unitsLoading, unitName, isSerialized }: {
    form: UseFormReturn<FormValues>
    control: Control<FormValues>
    units: WhUnit[] | undefined
    unitsLoading: boolean
    unitName: string | undefined
    isSerialized: boolean
}) => {
    const { t } = useTranslation()
    return (
        <section className="md:col-span-2 rounded-lg border bg-muted/20 p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormInput
                    required
                    name="name"
                    label={t("form.name")}
                    methods={form}
                    wrapperClassName="md:col-span-2"
                />

                <FormCombobox
                    required
                    name="unit"
                    label={t("form.unit")}
                    placeholder={t("wh.choose")}
                    control={control}
                    options={units}
                    valueKey="id"
                    labelKey="name"
                    isLoading={unitsLoading}
                    wrapperClassName="md:col-span-1"
                />

                <FormNumberInput
                    required
                    name="min_quantity"
                    label={t("wh.min_quantity")}
                    control={control}
                    allowNegative={false}
                    suffix={(unitName ? ` ${unitName}` : undefined) as string}
                    wrapperClassName="md:col-span-1"
                />

                <FormNumberInput
                    name="tire_km_limit"
                    label={t("wh.tire_km_limit")}
                    control={control}
                    decimalScale={0}
                    allowNegative={false}
                    suffix={` ${t("trips.units.km")}`}
                    wrapperClassName="md:col-span-2"
                />

                <Controller
                    name="is_serialized"
                    control={control}
                    render={({ field }) => (
                        <div className="md:col-span-2 flex items-center gap-2">
                            <Switch
                                id="is_serialized"
                                checked={field.value}
                                onCheckedChange={field.onChange}
                            />
                            <Label htmlFor="is_serialized">
                                {t("wh.serialized_label")}
                            </Label>
                        </div>
                    )}
                />

                <Controller
                    name="is_fuel"
                    control={control}
                    render={({ field }) => (
                        <div className="md:col-span-2 flex flex-col gap-1">
                            <div className="flex items-center gap-2">
                                <Switch
                                    id="is_fuel"
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                />
                                <Label htmlFor="is_fuel">
                                    {t("wh.fuel_label")}
                                </Label>
                            </div>
                            <span className="text-xs text-muted-foreground">
                                {t("wh.fuel_hint")}
                            </span>
                        </div>
                    )}
                />

                {isSerialized && (
                    <FormInput
                        name="serial_prefix"
                        label={t("wh.serial_prefix")}
                        placeholder={t("wh.serial_prefix_example")}
                        methods={form}
                        wrapperClassName="md:col-span-2"
                    />
                )}
            </div>
        </section>
    )
}
