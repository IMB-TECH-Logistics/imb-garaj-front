import { formatMoney } from "@/lib/format-money"
import { useTranslation } from "react-i18next"
import { formatDateTime, type VstOverview, type VstSummary } from "./types"
import { Box, Line, n } from "./parts"

type Props = { overview: VstOverview | undefined; summary: VstSummary }

export const VstSummaryBoxes = ({ overview, summary }: Props) => {
    const { t } = useTranslation()
    const inc = summary?.income.by_kind ?? {}
    const out = summary?.outcome.by_kind ?? {}
    return (
        <>
            <Box>
                <Line strong label={t("vst.total")} value={n(overview?.total)} />
                <Line sub label={t("vst.garage")} value={n(overview?.garage.balance)} />
                <Line sub label={t("vst.drivers")} value={n(overview?.drivers.total)} />
                {overview && n(overview.drivers.total) !== n(overview.drivers.computed_total) && (
                    <span className="text-xs text-destructive">
                        {t("vst.drivers_mismatch")}: {formatMoney(n(overview.drivers.computed_total))}
                    </span>
                )}
            </Box>

            <Box>
                <Line strong label={t("vst.start_balance")} value={n(summary?.start_balance)} />
            </Box>
            <Box>
                <Line strong accent label={t("vst.income")} value={n(summary?.income.total)} />
                <Line sub label={t("vst.advance_from_payer")} value={n(inc.advance_from_payer)} />
                <Line sub label={t("vst.driver_income")} value={n(inc.driver_cash_income)} />
                <Line sub label={t("vst.garage_income")} value={n(inc.garage_income)} />
                {!!n(inc.advance_other) && <Line sub label={t("vst.advance_other")} value={n(inc.advance_other)} />}
                {!!n(inc.other_income) && <Line sub label={t("vst.other")} value={n(inc.other_income)} />}
            </Box>
            <Box>
                <Line strong label={t("vst.outcome")} value={n(summary?.outcome.total)} />
                <Line sub label={t("vst.driver_expense")} value={n(out.driver_cash_expense)} />
                <Line sub label={t("vst.garage_expense")} value={n(out.garage_expense)} />
                {!!n(out.other_expense) && <Line sub label={t("vst.other")} value={n(out.other_expense)} />}
            </Box>
            <Box>
                <Line strong label={t("vst.residue")} value={n(summary?.end_balance)} />
                <Line sub label={t("vst.garage")} value={n(summary?.residue.garage)} />
                <Line sub label={t("vst.drivers")} value={n(summary?.residue.drivers)} />
            </Box>
        </>
    )
}

export const VstPayerPaid = ({ summary }: { summary: VstSummary | undefined }) => {
    const { t } = useTranslation()
    return (
        <>
            {!!summary?.payer_paid?.length && (
                <Box>
                    {summary.payer_paid.map((p) => (
                        <div key={p.user_id} className="flex flex-col gap-1">
                            <Line strong label={`${p.name} ${t("vst.gave_period")}`} value={n(p.total)} />
                            <Line sub label={t("vst.to_driver_short")} value={n(p.to_drivers)} />
                            <Line sub label={t("vst.expenses")} value={n(p.expenses)} />
                        </div>
                    ))}
                </Box>
            )}
            {summary?.started_at && (
                <p className="text-xs text-muted-foreground">
                    {t("vst.started_at")}: {formatDateTime(summary.started_at)}
                </p>
            )}
        </>
    )
}
