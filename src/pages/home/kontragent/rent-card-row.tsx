import { Button } from "@/components/ui/button"
import { Pencil, Trash2 } from "lucide-react"
import { useTranslation } from "react-i18next"
import { num } from "./api"
import { VehicleRent, dayLabel, usd } from "./rent-common"

type Props = { rent: VehicleRent; canEdit: boolean; onEdit: (r: VehicleRent) => void; onDelete: (r: VehicleRent) => void }

export const RentCardRow = ({ rent: r, canEdit, onEdit, onDelete }: Props) => {
    const { t } = useTranslation()
    const partLabel = (p: string) => t(`fin_report.part.${p}`)
    return (
        <div className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
            <span>
                <span className="font-medium">{r.plate}</span>
                <span className="text-muted-foreground">
                    {" "}
                    · {partLabel(r.part)}
                </span>
            </span>
            <span className="flex items-center gap-2">
                <span className="tabular-nums">
                    {usd(r.monthly_usd)}
                    {num(r.vat_percent) ?
                        ` + ${num(r.vat_percent)}% ${t("fin_report.vat")}`
                    :   ""}{" "}
                    / {t("fin_report.rent_card.month")}
                    {r.since && (
                        <span className="text-muted-foreground">
                            {" "}
                            ·{" "}
                            {t("fin_report.rent_card.since_label", { date: dayLabel(r.since) })}
                        </span>
                    )}
                    {num(r.price_usd) > 0 && (
                        <span className="text-muted-foreground">
                            {" "}
                            ·{" "}
                            {t("fin_report.rent_card.price_label", { price: usd(r.price_usd) })}
                        </span>
                    )}
                </span>
                {canEdit && (
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        aria-label={t("actions.edit")}
                        title={t("actions.edit")}
                        onClick={() => onEdit(r)}
                    >
                        <Pencil className="w-3.5 h-3.5" />
                    </Button>
                )}
                {canEdit && (
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive"
                        aria-label={t("actions.delete")}
                        onClick={() => onDelete(r)}
                    >
                        <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                )}
            </span>
        </div>
    )
}
