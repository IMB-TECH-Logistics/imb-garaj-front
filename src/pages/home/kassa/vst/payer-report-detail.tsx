import { formatMoney } from "@/lib/format-money"
import { useTranslation } from "react-i18next"
import { formatDateTime, type PayerReportData } from "./types"

export const PayerReportDetail = ({ detail }: { detail: PayerReportData | undefined }) => {
    const { t } = useTranslation()
    return (
        <div className="flex flex-col gap-2 max-h-[70vh] overflow-auto">
            <div className="flex justify-between text-sm">
                <span>{detail?.payer_name} · {detail?.from_date} – {detail?.to_date}</span>
                <span className="font-semibold">{formatMoney(Number(detail?.total ?? 0))} {t("page.som")}</span>
            </div>
            <div className="divide-y text-sm">
                {(detail?.rows ?? []).map((r) => (
                    <div key={r.id} className="grid grid-cols-[130px_1fr_110px] gap-2 py-1">
                        <span className="text-muted-foreground">{formatDateTime(r.paid_at)}</span>
                        <span className="truncate">{r.driver_name || r.category}{r.vehicle ? ` · ${r.vehicle}` : ""}{r.comment ? ` — ${r.comment}` : ""}</span>
                        <span className="text-right">{formatMoney(Number(r.amount))}</span>
                    </div>
                ))}
            </div>
        </div>
    )
}
