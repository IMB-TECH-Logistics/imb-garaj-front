import { Card, CardContent } from "@/components/ui/card"
import { amountText, num } from "@/pages/home/kontragent/api"
import { Dispatch, SetStateAction } from "react"
import { useTranslation } from "react-i18next"
import { MonthlyReport } from "./api"
import { Items, Line, OfficeGroups, Section } from "./detail-lines"
import { LeasingSection, ManagementSection, RentCash, RentVehicles, TaxSection } from "./detail-sections"
import { SaveFn, ByLine } from "./detail-section-types"
import type { RentPart } from "./detail-sections-rent"

export const SimpleReportCard = ({
    r,
    id,
    editable,
    saving,
    save,
    byLine,
    feeUsd,
    setFeeUsd,
    rentParts,
    open,
    toggle,
}: {
    r: MonthlyReport
    id: number
    editable: boolean
    saving: boolean
    save: SaveFn
    byLine: ByLine
    feeUsd: string
    setFeeUsd: Dispatch<SetStateAction<string>>
    rentParts: RentPart[]
    open: Section | null
    toggle: (s: Section) => () => void
}) => {
    const { t } = useTranslation()
    return (
                    <Card>
                        <CardContent className="p-0">
                            <Line
                                label={t("fin_report.lines.income")}
                                value={num(r.income)}
                            />
                            <Line
                                label={t("fin_report.lines.trip_expense")}
                                value={-num(r.trip_expense)}
                            />
                            {(
                                ["trip_fuel", "trip_salary", "trip_other"] as const
                            ).map((k) => (
                                <Line
                                    key={k}
                                    sub
                                    label={t(`fin_report.lines.${k}`)}
                                    value={-num(r[k])}
                                />
                            ))}

                            <Line
                                label={t("fin_report.lines.other_expense")}
                                value={-num(r.other_expense)}
                                open={open === "other"}
                                onClick={toggle("other")}
                            />
                            {open === "other" && (
                                <>
                                    <Line
                                        sub
                                        label={t(
                                            "fin_report.lines.company_vehicle_expense",
                                        )}
                                        value={-num(r.company_vehicle_expense)}
                                    />
                                    {num(r.recoverable) > 0 && (
                                        <p className="pl-12 pr-4 py-1 text-xs text-muted-foreground border-b">
                                            {t("fin_report.recoverable_note", {
                                                amount: amountText(
                                                    r.recoverable,
                                                ),
                                            })}
                                        </p>
                                    )}
                                    <Line
                                        sub
                                        label={t(
                                            "fin_report.lines.other_kassa",
                                        )}
                                        value={-num(r.other)}
                                    />
                                    <Items items={byLine("other")} />
                                </>
                            )}

                            <Line
                                label={t("fin_report.lines.profit")}
                                value={num(r.profit)}
                                strong
                                tone="head"
                            />

                            {!r.leasing_mode && (
                            <>
                            <Line
                                label={t("fin_report.lines.tax")}
                                value={-num(r.tax_total)}
                                indent
                                open={open === "tax"}
                                onClick={toggle("tax")}
                            />
{open === "tax" && (
<TaxSection r={r} id={id} editable={editable} saving={saving} save={save} byLine={byLine} />
)}

                            </>
                            )}

                            <Line
                                label={
                                    r.leasing_mode ?
                                        t("fin_report.lines.office")
                                    :   t("fin_report.lines.management")
                                }
                                value={-num(r.management_total)}
                                indent
                                open={open === "management"}
                                onClick={toggle("management")}
                            />
                            {open === "management" && r.leasing_mode && (
                                <OfficeGroups items={byLine("management")} />
                            )}
{open === "management" && !r.leasing_mode && (
<ManagementSection r={r} id={id} editable={editable} saving={saving} save={save} byLine={byLine} feeUsd={feeUsd} setFeeUsd={setFeeUsd} />
)}

                            {(!r.leasing_mode || num(r.rent_total) !== 0) && (
                            <>
                            {rentParts.map((g) => (
                                <div key={g.part}>
                                    <Line
                                        label={`${t("fin_report.lines.rent")} — ${t(`fin_report.part.${g.part}`)} → ${g.owners}`}
                                        value={-g.total}
                                        indent
                                        open={open === `rent_${g.part}`}
                                        onClick={toggle(`rent_${g.part}`)}
                                    />
                                    {open === `rent_${g.part}` && <RentVehicles rows={g.rows} />}
                                </div>
                            ))}
                            {(rentParts.length === 0 || num(r.rent) !== 0) && (
                                <Line
                                    label={t(rentParts.length ? "fin_report.lines.rent_kassa" : "fin_report.lines.rent")}
                                    value={-num(rentParts.length ? r.rent : r.rent_total)}
                                    indent
                                    open={open === "rent"}
                                    onClick={toggle("rent")}
                                />
                            )}
                            {open === "rent" && <RentCash empty={rentParts.length === 0} items={byLine("rent")} />}

                            </>
                            )}

                            <Line
                                label={t("fin_report.lines.net")}
                                value={num(r.net)}
                                strong
                                tone="total"
                            />

                            {r.leasing_mode && (
                                <>
                                    <Line
                                        label={t("fin_report.lines.leasing")}
                                        value={-num(r.leasing_total)}
                                        indent
                                        open={open === "leasing"}
                                        onClick={toggle("leasing")}
                                    />
{open === "leasing" && (
<LeasingSection r={r} id={id} editable={editable} saving={saving} save={save} />
)}
                                </>
                            )}
                        </CardContent>
                    </Card>
    )
}
