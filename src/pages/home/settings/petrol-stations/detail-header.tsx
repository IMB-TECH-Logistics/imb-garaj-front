import ParamDateRange from "@/components/as-params/date-picker-range"
import { Button } from "@/components/ui/button"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select-primitives"
import { ArrowLeft, MapPin, Plus } from "lucide-react"
import type { TFunction } from "i18next"
import { type PetrolStationRow } from "./cols"
import { TABS } from "./use-petrol-detail"

type Props = {
    t: TFunction
    station: PetrolStationRow | undefined
    activeTab: string
    setTab: (key: string) => void
    hasControl: boolean
    goBack: () => void
    openExpense: () => void
    openTopUp: () => void
}

export const PetrolDetailHeader = ({ t, station, activeTab, setTab, hasControl, goBack, openExpense, openTopUp }: Props) => (
    <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
            <Button aria-label={t("actions.back")}
                variant="ghost"
                size="icon"
                onClick={() =>
                    goBack()
                }
                className="shrink-0"
            >
                <ArrowLeft size={18} />
            </Button>
            <div>
                <h1 className="text-xl font-semibold leading-tight">
                    {station?.name ?? t("settings.petrol.station")}
                </h1>
                {station?.address && (
                    <span className="text-sm text-muted-foreground inline-flex items-center gap-1.5 mt-0.5">
                        <MapPin size={12} />
                        {station.address}
                    </span>
                )}
            </div>
        </div>
        <div className="flex items-center gap-2 ml-auto flex-wrap justify-end">
            <div className="w-64 shrink-0">
                <ParamDateRange from="from_date" to="to_date" />
            </div>
            <Select value={activeTab} onValueChange={setTab}>
                <SelectTrigger className="w-36 !bg-background dark:!bg-secondary">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    {TABS.map((tab) => (
                        <SelectItem key={tab.key} value={tab.key}>
                            {t(tab.labelKey)}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            {hasControl && (
                <div className="flex items-center gap-2">
                    <Button onClick={openExpense} className="gap-1.5">
                        <Plus size={16} />
                        {t("settings.petrol.expense")}
                    </Button>
                    <Button onClick={openTopUp} className="gap-1.5">
                        <Plus size={16} />
                        {t("settings.petrol.prepayment")}
                    </Button>
                </div>
            )}
        </div>
    </div>
)
