import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { num } from "@/pages/home/kontragent/api"
import { Info } from "lucide-react"
import { useTranslation } from "react-i18next"
import { MonthlyReport, reportUrl } from "./api"
import { Money } from "./index"
import { Items, Line, TaxLine, usd } from "./detail-lines"
import { SaveFn, ByLine } from "./detail-section-types"

export type RentPart = {
    part: "head" | "trailer"
    rows: (MonthlyReport["owners"][number]["vehicles"][number] & { owner: string })[]
    total: number
    owners: string
}

export const RentSection = ({
    r,
    rentParts,
    byLine,
}: {
    r: MonthlyReport
    rentParts: RentPart[]
    byLine: ByLine
}) => {
    const { t } = useTranslation()
    return (
                                <>
                                    {rentParts.length === 0 && (
                                        <p className="pl-12 pr-4 py-1.5 text-xs text-muted-foreground border-b">
                                            {t("fin_report.no_rent")}
                                        </p>
                                    )}
                                    {rentParts.map((g) => (
                                        <div key={g.part}>
                                            <Line
                                                sub
                                                label={`${t(`fin_report.part.${g.part}`)} → ${g.owners}`}
                                                value={-g.total}
                                            />
                                            {g.rows.map((v) => (
                                                <div
                                                    key={`${v.vehicle}-${v.part}`}
                                                    className="flex items-center justify-between gap-3 pl-12 pr-4 py-1 text-xs border-b bg-muted/10"
                                                >
                                                    <span className="flex min-w-0 items-center gap-1.5 pl-4 text-muted-foreground">
                                                        <span className="truncate">
                                                            {v.plate}
                                                        </span>
                                                        <TooltipProvider
                                                            delayDuration={100}
                                                        >
                                                            <Tooltip>
                                                                <TooltipTrigger
                                                                    asChild
                                                                >
                                                                    <Info
                                                                        className="h-3.5 w-3.5 shrink-0 cursor-help"
                                                                        aria-label={t(
                                                                            "fin_report.rent_info",
                                                                        )}
                                                                    />
                                                                </TooltipTrigger>
                                                                <TooltipContent>
                                                                    {t(
                                                                        `fin_report.part.${v.part}`,
                                                                    )}{" "}
                                                                    ·{" "}
                                                                    {usd(
                                                                        v.rent_usd,
                                                                    )}{" "}
                                                                    +{" "}
                                                                    {num(
                                                                        v.vat_percent,
                                                                    )}
                                                                    %{" "}
                                                                    {t(
                                                                        "fin_report.vat",
                                                                    )}{" "}
                                                                    → {v.owner}
                                                                </TooltipContent>
                                                            </Tooltip>
                                                        </TooltipProvider>
                                                    </span>
                                                    <Money
                                                        value={-num(v.rent)}
                                                    />
                                                </div>
                                            ))}
                                        </div>
                                    ))}
                                    {num(r.rent) !== 0 && (
                                        <>
                                            <Line
                                                sub
                                                label={t(
                                                    "fin_report.lines.rent_kassa",
                                                )}
                                                value={-num(r.rent)}
                                            />
                                            <Items items={byLine("rent")} />
                                        </>
                                    )}
                                </>
    )
}

export const LeasingSection = ({
    r,
    id,
    editable,
    saving,
    save,
}: {
    r: MonthlyReport
    id: number
    editable: boolean
    saving: boolean
    save: SaveFn
}) => {
    return (
        <>
            {r.owners
                                            .filter((o) => (o.leasing_vehicles ?? []).length > 0)
                                            .map((o) => (
                                                <div key={o.kontragent}>
                                                    <Line sub label={o.name} value={-num(o.leasing)} />
                                                    {(o.leasing_vehicles ?? []).map((v) => (
                                                        <TaxLine
                                                            key={v.vehicle}
                                                            label={v.plate}
                                                            total={num(v.amount)}
                                                            manual={num(v.amount)}
                                                            editable={editable}
                                                            saving={saving}
                                                            onSave={(val) =>
                                                                save(reportUrl(id), {
                                                                    leasing: { [String(v.vehicle)]: val },
                                                                })
                                                            }
                                                        />
                                                    ))}
                                                </div>
                                            ))}
        </>
    )
}
