import ParamDateRange from "@/components/as-params/date-picker-range"
import ParamTabs from "@/components/as-params/tabs"
import { Badge } from "@/components/ui/badge"
import { formatMoney } from "@/lib/format-money"
import { useTranslation } from "react-i18next"

export interface PetrolTabCounts {
    methaneCount?: number | undefined
    dieselCount?: number | undefined
    cashCount?: number | undefined
    bankCount?: number | undefined
    vehicleFuelCount?: number | undefined
}

export const PetrolTabs = ({ bankEnabled, counts }: { bankEnabled: boolean; counts: PetrolTabCounts }) => {
    const { t } = useTranslation()
    const { methaneCount, dieselCount, cashCount, bankCount, vehicleFuelCount } = counts
    const tabLabel = (label: string, count?: number) => (
        <span className="flex items-center gap-2">
            {label}
            {count !== undefined && <Badge className="text-xs">{formatMoney(count)}</Badge>}
        </span>
    )
    return (
            <ParamTabs
                paramName="fuel"
                right={<ParamDateRange from="from_date" to="to_date" />}
                options={[
                    {
                        value: "methane",
                        label: tabLabel(t("settings.petrol.tab_methane"), methaneCount),
                    },
                    {
                        value: "diesel",
                        label: tabLabel(t("settings.petrol.tab_diesel"), dieselCount),
                    },
                    {
                        value: "cash",
                        label: tabLabel(t("settings.petrol.tab_cash"), cashCount),
                    },
                    ...(bankEnabled ?
                        [{
                            value: "bank",
                            label: tabLabel(t("settings.petrol.tab_bank"), bankCount),
                        }]
                    :   []),
                    {
                        value: "vehicles",
                        label: tabLabel(t("settings.petrol.tab_vehicles"), vehicleFuelCount),
                    },
                ]}
            />
    )
}
