import { Button } from "@/components/ui/button"
import { Trash2 } from "lucide-react"
import { useTranslation } from "react-i18next"
import { num } from "./api"
import { HistoryRow, VEHICLE_RENTS, dayLabel, prevDay, usd } from "./rent-common"

export const RentHistoryList = ({
    history,
    rentId,
    onRemove,
}: {
    history: HistoryRow[]
    rentId: number
    onRemove: (url: string) => void
}) => {
    const { t } = useTranslation()
    return (
        <div className="flex flex-col gap-1 pt-1">
            <div className="text-sm font-medium">
                {t("fin_report.rent_card.history_title")}
            </div>
            <div className="flex flex-col divide-y rounded-md border text-sm">
                {history.map((h, i) => {
                    const next = history[i + 1]
                    const from =
                        h.since ?
                            dayLabel(h.since)
                        :   t("fin_report.rent_card.from_start")
                    const to =
                        next?.since ?
                            dayLabel(prevDay(next.since))
                        :   t("fin_report.rent_card.until_now")
                    return (
                        <div
                            key={h.key}
                            className="flex items-center justify-between gap-2 px-2 py-1.5"
                        >
                            <span className={next ? "text-muted-foreground" : ""}>
                                {from} – {to}
                            </span>
                            <span className="flex items-center gap-1.5 tabular-nums">
                                {usd(h.monthly_usd)}
                                {num(h.vat_percent) ?
                                    <span className="text-muted-foreground">
                                        {" "}
                                        + {num(h.vat_percent)}%
                                    </span>
                                :   null}
                                {h.periodId ?
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="h-6 w-6 text-destructive"
                                        aria-label={t("actions.delete")}
                                        onClick={() =>
                                            onRemove(
                                                `${VEHICLE_RENTS}/${rentId}/periods/${h.periodId}`,
                                            )
                                        }
                                    >
                                        <Trash2 className="w-3 h-3" />
                                    </Button>
                                :   <span className="w-6" />}
                            </span>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}
