import type { Control, FieldValues, Path } from "react-hook-form"
import { FormNumberInput } from "@/components/form/number-input"
import { useTranslation } from "react-i18next"

// Egasi bu qismni necha pulga olgan: balansda «egasining mulki» bo'lib ko'rinadi
export const PriceFields = <T extends FieldValues>({ control }: { control: Control<T> }) => {
    const { t } = useTranslation()
    return (
        <div className="flex flex-col gap-3">
            <FormNumberInput
                control={control}
                name={"price_usd" as Path<T>}
                label={t("fin_report.rent_card.price_usd")}
                thousandSeparator=" "
                decimalScale={0}
                allowNegative={false}
            />
            <FormNumberInput
                control={control}
                name={"price_rate" as Path<T>}
                label={t("fin_report.rent_card.price_rate")}
                thousandSeparator=" "
                decimalScale={2}
                allowNegative={false}
            />
        </div>
    )
}
