import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useDownloadAsExcel } from "@/hooks/useDownloadAsExcel"
import { usePost } from "@/hooks/usePost"
import { cn } from "@/lib/utils"
import { useNavigate } from "@tanstack/react-router"
import { format } from "date-fns"
import { ArrowLeft, Download, RefreshCw, Trash2 } from "lucide-react"
import { useTranslation } from "react-i18next"
import { MonthlyReport, reportUrl } from "./api"

export const DetailHeader = ({
    r,
    id,
    draft,
    editable,
    recalc,
    recalculating,
    excel,
    openDelete,
}: {
    r: MonthlyReport
    id: number
    draft: boolean
    editable: boolean
    recalc: ReturnType<typeof usePost>["mutate"]
    recalculating: boolean
    excel: ReturnType<typeof useDownloadAsExcel>
    openDelete: () => void
}) => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    return (
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <Button
                        variant="outline"
                        size="icon"
                        aria-label={t("actions.back")}
                        onClick={() => navigate({ to: "/moliyaviy-hisobot" })}
                    >
                        <ArrowLeft className="w-4 h-4" />
                    </Button>
                    <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                            <h1 className="text-xl font-semibold">
                                {r.month_label}
                            </h1>
                            <Badge
                                variant="outline"
                                className={cn(
                                    draft ?
                                        "border-amber-500/40 text-amber-600"
                                    :   "border-green-600/40 text-green-600",
                                )}
                            >
                                {draft ?
                                    t("fin_report.status.draft")
                                :   t("fin_report.status.approved")}
                            </Badge>
                        </div>
                        <span className="text-xs text-muted-foreground">
                            {r.computed_at ?
                                `${t("fin_report.computed_at")}: ${format(new Date(r.computed_at), "dd.MM.yyyy HH:mm")}`
                            :   ""}
                        </span>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {editable && (
                        <Button
                            variant="outline"
                            onClick={() =>
                                recalc(reportUrl(id, "recalculate"), {})
                            }
                            loading={recalculating}
                        >
                            <RefreshCw className="w-4 h-4" />
                            {t("fin_report.recalculate")}
                        </Button>
                    )}
                    <Button
                        onClick={() => excel.trigger()}
                        loading={excel.isFetching}
                    >
                        <Download className="w-4 h-4" />
                        {t("fin_report.download")}
                    </Button>
                    {editable && (
                        <Button
                            variant="outline"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            aria-label={t("actions.delete")}
                            onClick={openDelete}
                        >
                            <Trash2 className="w-4 h-4" />
                        </Button>
                    )}
                </div>
            </div>
    )
}
