import { Badge } from "@/components/ui/badge"
import { formatMoney } from "@/lib/format-money"
import { useTranslation } from "react-i18next"
import { PendingSalaryRow } from "./use-close-preview"

export function PendingSalaryList({ rows }: { rows: PendingSalaryRow[] }) {
    const { t } = useTranslation()
    return (
        <div className="mt-4">
            <div className="mb-2 flex items-center gap-3">
                <h2 className="text-base font-semibold">{t("table.not_paid")}</h2>
                <Badge className="text-sm">{rows.length}</Badge>
            </div>
            <div className="flex flex-col divide-y rounded-md border">
                {rows.map((r) => (
                    <div key={r.key} className="flex items-center gap-3 px-3 py-2 text-sm">
                        <span className="whitespace-nowrap font-medium text-red-500 tabular-nums">-{formatMoney(r.amount)}</span>
                        <span className="flex-1">{r.route}</span>
                        <span className="whitespace-nowrap text-muted-foreground">{r.date ? r.date.slice(0, 10) : "—"}</span>
                    </div>
                ))}
            </div>
        </div>
    )
}
