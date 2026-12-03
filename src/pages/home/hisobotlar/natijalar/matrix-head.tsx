import { cn } from "@/lib/utils"
import { SquareArrowOutUpRight } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Col } from "./matrix-parts"

export function MatrixHead({ months, onOpen }: { months: Col[]; onOpen: (id: number) => void }) {
    const { t } = useTranslation()
    return (
                    <thead>
                        <tr className="border-b text-xs text-muted-foreground">
                            <th className="sticky left-0 z-10 bg-card px-4 py-2.5 text-left font-medium min-w-[220px]">Ko'rsatkich</th>
                            {months.map((r) => (
                                <th key={r.id} className="px-3 py-2 text-right font-medium min-w-[118px]">
                                    <button
                                        type="button"
                                        disabled={r.id < 0}
                                        onClick={() => onOpen(r.id)}
                                        className="group inline-flex flex-col items-end enabled:cursor-pointer"
                                        title={r.id < 0 ? undefined : "Batafsil / tahrirlash"}
                                    >
                                        <span className="inline-flex items-center gap-1.5 text-foreground whitespace-nowrap">
                                            <span className={cn(r.id > 0 && "underline-offset-2 group-hover:underline")}>{r.month_label}</span>
                                            {r.id > 0 && (
                                                <SquareArrowOutUpRight className="h-3.5 w-3.5 text-muted-foreground transition-colors group-hover:text-primary" aria-hidden />
                                            )}
                                        </span>
                                        <span className={cn("text-[10px] font-normal", r.status === "approved" ? "text-green-600" : "text-amber-600")}>
                                            {r._n ? `${r._n} oy · ` : ""}
                                            {r.status === "approved" ? t("fin_report.status.approved") : t("fin_report.status.draft")}
                                        </span>
                                        {r.id > 0 && r.unpriced_count > 0 && (
                                            <span className="mt-0.5 rounded border border-amber-500/40 px-1 text-[10px] font-normal text-amber-600">
                                                {t("fin_report.unpriced_short", { count: r.unpriced_count })}
                                            </span>
                                        )}
                                    </button>
                                </th>
                            ))}
                            <th className="sticky right-0 z-10 bg-card px-4 py-2 text-right font-medium min-w-[140px] border-l text-foreground">Jami</th>
                        </tr>
                    </thead>
    )
}
