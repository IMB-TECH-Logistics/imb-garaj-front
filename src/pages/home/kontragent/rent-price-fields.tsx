import { FormNumberInput } from "@/components/form/number-input"
import { useTranslation } from "react-i18next"

// Egasi bu qismni necha pulga olgan: balansda «egasining mulki» bo'lib ko'rinadi
export const PriceFields = ({ control }: { control: any }) => {
    const { t } = useTranslation()
    return (
        <div className="flex flex-col gap-3">
            <FormNumberInput
                control={control}
                name="price_usd"
                label={t("fin_report.rent_card.price_usd")}
                thousandSeparator=" "
                decimalScale={0}
                allowNegative={false}
            />
            <FormNumberInput
                control={control}
                name="price_rate"
                label={t("fin_report.rent_card.price_rate")}
                thousandSeparator=" "
                decimalScale={2}
                allowNegative={false}
            />
        </div>
    )
}
