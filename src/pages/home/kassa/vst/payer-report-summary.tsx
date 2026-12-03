import { formatMoney } from "@/lib/format-money"
import { useTranslation } from "react-i18next"
import type { PayerReportData } from "./types"

type Props = { preview: PayerReportData | undefined; unreportedCount: number }

export const PayerReportSummary = ({ preview, unreportedCount }: Props) => {
    const { t } = useTranslation()
    return (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="rounded-lg border bg-card p-3">
                        <p className="text-sm text-muted-foreground">{t("vst.period_total")}</p>
                        <p className="text-xl font-semibold">
                            {formatMoney(Number(preview?.total ?? 0))} {t("page.som")}
                        </p>
                        <p className="text-xs text-muted-foreground">
                            {preview?.count ?? 0} {t("vst.payments")} · {t("vst.not_reported")}: {unreportedCount}
                        </p>
                    </div>
                    <div className="rounded-lg border bg-card p-3 max-h-32 overflow-auto">
                        <p className="text-sm text-muted-foreground mb-1">{t("vst.by_driver")}</p>
                        {(preview?.by_driver ?? []).map((r) => (
                            <div key={r.name} className="flex justify-between text-sm">
                                <span className="truncate">{r.name}</span>
                                <span>{formatMoney(Number(r.amount))}</span>
                            </div>
                        ))}
                    </div>
                    <div className="rounded-lg border bg-card p-3 max-h-32 overflow-auto">
                        <p className="text-sm text-muted-foreground mb-1">{t("vst.by_category")}</p>
                        {(preview?.by_category ?? []).map((r) => (
                            <div key={r.name} className="flex justify-between text-sm">
                                <span className="truncate">{r.name}</span>
                                <span>{formatMoney(Number(r.amount))}</span>
                            </div>
                        ))}
                    </div>
                </div>
    )
}
