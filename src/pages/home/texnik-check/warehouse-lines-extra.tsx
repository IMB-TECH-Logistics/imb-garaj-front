import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { useTranslation } from "react-i18next"
import { GRID } from "./warehouse-lines-parts"
import type { LotOption } from "./warehouse-lines-parts"

export const SerialLotOption = ({ option: o }: { option: LotOption }) => {
    const { t } = useTranslation()
    return (
        <span className="flex items-center gap-2 min-w-0">
            <span className="font-mono truncate">{o.name}</span>
            {o.condition && (
                <Badge variant={o.condition === "new" ? "default" : "secondary"}>
                    {t(`texnik.serial.${o.condition}`)}
                </Badge>
            )}
        </span>
    )
}

export const StockErrorRow = () => {
    const { t } = useTranslation()
    return (
        <div className={cn(GRID, "-mt-1.5")}>
            <span className="max-sm:hidden" />
            <span className="max-sm:hidden" />
            <span className="px-0.5 text-xs text-destructive">{t("wh.tech.err_stock_line")}</span>
        </div>
    )
}

export const LinesHeader = ({ showFactory }: { showFactory: boolean }) => {
    const { t } = useTranslation()
    return (
        <div className={cn(GRID, "max-sm:hidden text-xs text-muted-foreground px-0.5")}>
            <span>{t("wh.product")}</span>
            <span>{showFactory ? t("wh.factory_number") : ""}</span>
            <span>{t("form.quantity")}</span>
            <span className="w-8" />
        </div>
    )
}
