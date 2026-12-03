import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip"
import { usePatch } from "@/hooks/usePatch"
import { num } from "@/pages/home/kontragent/api"
import { Info } from "lucide-react"
import { Dispatch, SetStateAction } from "react"
import { useTranslation } from "react-i18next"
import { MonthlyReport, OverheadItem, OverheadKey, reportUrl } from "./api"
import { Money } from "./index"
import { Items, Line, ManualTaxKey, TaxLine, USD_RE, usd } from "./detail-lines"

type SaveFn = ReturnType<typeof usePatch>["mutate"]
type ByLine = (k: OverheadKey) => OverheadItem[]

export const TaxSection = ({
    r,
    id,
    editable,
    saving,
    save,
    byLine,
}: {
    r: MonthlyReport
    id: number
    editable: boolean
    saving: boolean
    save: SaveFn
    byLine: ByLine
}) => {
    const { t } = useTranslation()
    return (
                                <>
                                    {(
                                        [
                                            "tax_profit",
                                            "tax_vat",
                                            "tax_payroll",
                                            "tax_cash",
                                        ] as const
                                    ).map((k) => (
                                        <div key={k}>
                                            <TaxLine
                                                label={t(
                                                    `fin_report.lines.${k}`,
                                                )}
                                                total={num(r[k])}
                                                manual={num(
                                                    r[
                                                        `${k}_manual` as ManualTaxKey
                                                    ] ?? "0",
                                                )}
                                                formula={!!r.tax_params?.enabled}
                                                editable={editable}
                                                saving={saving}
                                                onSave={(v) =>
                                                    save(reportUrl(id), {
                                                        [`${k}_manual`]: v,
                                                    })
                                                }
                                            />
                                            <Items items={byLine(k)} />
                                        </div>
                                    ))}
                                    {num(r.tax) !== 0 && (
                                        <>
                                            <Line
                                                sub
                                                label={t(
                                                    "fin_report.lines.tax_other",
                                                )}
                                                value={-num(r.tax)}
                                            />
                                            <Items items={byLine("tax")} />
                                        </>
                                    )}
                                </>
    )
}

export const ManagementSection = ({
    r,
    id,
    editable,
    saving,
    save,
    byLine,
    feeUsd,
    setFeeUsd,
}: {
    r: MonthlyReport
    id: number
    editable: boolean
    saving: boolean
    save: SaveFn
    byLine: ByLine
    feeUsd: string
    setFeeUsd: Dispatch<SetStateAction<string>>
}) => {
    const { t } = useTranslation()
    return (
                                <>
                                    <div className="flex items-center justify-between gap-3 pl-12 pr-4 py-1.5 text-xs border-b bg-muted/10">
                                        <span className="flex items-center gap-1.5 text-muted-foreground">
                                            {editable ?
                                                <>
                                                    $
                                                    <Input
                                                        wrapperClassName="h-7 w-20 sm:w-20"
                                                        className="h-7 w-20 text-right text-xs"
                                                        type="text"
                                                        inputMode="decimal"
                                                        value={feeUsd}
                                                        onChange={(e) => {
                                                            const v =
                                                                e.target.value.replace(
                                                                    ",",
                                                                    ".",
                                                                )
                                                            if (USD_RE.test(v))
                                                                setFeeUsd(v)
                                                        }}
                                                    />
                                                    {num(feeUsd) !==
                                                        num(
                                                            r.management_fee_usd,
                                                        ) && (
                                                        <Button
                                                            size="sm"
                                                            className="h-7 px-2 text-xs"
                                                            loading={saving}
                                                            onClick={() =>
                                                                save(
                                                                    reportUrl(
                                                                        id,
                                                                    ),
                                                                    {
                                                                        management_fee_usd:
                                                                            num(
                                                                                feeUsd,
                                                                            ),
                                                                    },
                                                                )
                                                            }
                                                        >
                                                            {t("actions.save")}
                                                        </Button>
                                                    )}
                                                </>
                                            :   usd(r.management_fee_usd)}
                                            ×{" "}
                                            {t("fin_report.fleet", {
                                                count: r.fleet,
                                            })}
                                        </span>
                                        <Money value={-num(r.management_fee)} />
                                    </div>
                                    <Line
                                        sub
                                        label={t(
                                            "fin_report.lines.management_kassa",
                                        )}
                                        value={-num(r.management)}
                                    />
                                    <Items items={byLine("management")} />
                                </>
    )
}

type RentPart = {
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
