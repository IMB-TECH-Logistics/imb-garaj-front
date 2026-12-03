import FieldLabel from "@/components/form/form-label"
import { FormNumberInput } from "@/components/form/number-input"
import type { Control } from "react-hook-form"
import { useTranslation } from "react-i18next"
import type { FormValues } from "./use-product-form"

type Prefix = "life" | "service"

const DurationRow = ({ control, prefix, labelKey }: {
    control: Control<FormValues>
    prefix: Prefix
    labelKey: string
}) => {
    const { t } = useTranslation()
    return (
        <div className="md:col-span-2 flex flex-col">
            <FieldLabel htmlFor={`${prefix}_years`} required={false} isError={false}>
                {t(labelKey)}
            </FieldLabel>
            <div className="grid grid-cols-3 gap-3">
                {(["years", "months", "days"] as const).map((unit) => (
                    <FormNumberInput
                        key={unit}
                        name={`${prefix}_${unit}`}
                        control={control}
                        placeholder={t(`wh.${unit}`)}
                        decimalScale={0}
                        allowNegative={false}
                        suffix={` ${t(`wh.${unit}`)}`}
                    />
                ))}
            </div>
        </div>
    )
}

export const ProductDurationSection = ({ control }: { control: Control<FormValues> }) => (
    <section className="md:col-span-2 rounded-lg border bg-muted/20 p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <DurationRow control={control} prefix="life" labelKey="wh.life" />
            <DurationRow control={control} prefix="service" labelKey="wh.service_life" />
        </div>
    </section>
)
