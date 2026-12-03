import { formatMoney } from "@/lib/format-money"
import { cn } from "@/lib/utils"
import { useTranslation } from "react-i18next"
import { n } from "./parts"
import { type VstDriverRow } from "./types"

export const VstDriversList = ({ drivers, onPick }: { drivers: VstDriverRow[]; onPick: (d: VstDriverRow) => void }) => {
    const { t } = useTranslation()
    return (
        <div className="border-t pt-3 flex flex-col min-h-0">
            <p className="text-sm font-medium text-muted-foreground mb-2">
                {t("vst.drivers")} · {drivers.length}
            </p>
            <div className="space-y-1">
                {drivers.map((d, i) => (
                    <div
                        key={d.driver_id}
                        onClick={() => onPick(d)}
                        className="flex items-center justify-between py-1.5 px-2 rounded-md cursor-pointer hover:bg-muted/80"
                    >
                        <span className="text-sm flex items-center gap-2 min-w-0">
                            <span className="text-xs text-muted-foreground w-4 text-right">{i + 1}</span>
                            <span className="truncate">{d.full_name}</span>
                        </span>
                        <span className={cn("text-sm font-medium", n(d.balance) < 0 && "text-destructive")}>
                            {formatMoney(n(d.balance))}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    )
}
