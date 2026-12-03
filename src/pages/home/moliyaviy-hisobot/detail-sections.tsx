import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { num } from "@/pages/home/kontragent/api"
import { Dispatch, SetStateAction } from "react"
import { useTranslation } from "react-i18next"
import { MonthlyReport, reportUrl } from "./api"
import { Money } from "./index"
import { Items, Line, ManualTaxKey, TaxLine, USD_RE, usd } from "./detail-lines"
import { SaveFn, ByLine } from "./detail-section-types"

export { RentSection, LeasingSection } from "./detail-sections-rent"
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
