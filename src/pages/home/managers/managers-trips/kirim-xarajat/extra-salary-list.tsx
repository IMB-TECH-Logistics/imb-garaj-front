import { Badge } from "@/components/ui/badge"
import TableActions from "@/components/custom/table-actions"
import { formatMoney } from "@/lib/format-money"
import { useTranslation } from "react-i18next"
import { ExtraPayTarget } from "../../manager-reys/extra-pay-modal"
import { ExtraSalaryRow } from "./use-close-preview"

export function ExtraSalaryList({
    rows,
    canControl,
    locked,
    lockedTitle,
    onEdit,
    onDelete,
}: {
    rows: ExtraSalaryRow[]
    canControl: boolean
    locked: boolean
    lockedTitle?: string | undefined
    onEdit: (target: ExtraPayTarget) => void
    onDelete: (target: ExtraPayTarget) => void
}) {
    const { t } = useTranslation()
    return (
                    <div className="mt-4">
                        <div className="mb-2 flex items-center gap-3">
                            <h2 className="text-base font-semibold">{t("trips.reys_cols.extra_pay_list")}</h2>
                            <Badge className="text-sm">{rows.length}</Badge>
                        </div>
                        <div className="flex flex-col divide-y rounded-md border">
                            {rows.map((r) => (
                                <div key={r.key} className="flex items-center gap-3 px-3 py-2 text-sm">
                                    <span className="whitespace-nowrap font-medium text-red-500 tabular-nums">-{formatMoney(r.amount)}</span>
                                    <span className="flex-1">{r.route}</span>
                                    {r.comment && <span className="text-muted-foreground">{r.comment}</span>}
                                    <span className="whitespace-nowrap text-muted-foreground">{r.date ? String(r.date).slice(0, 10) : "—"}</span>
                                    {r.paid && <Badge variant="outline" className="h-5 px-1.5">{t("table.paid")}</Badge>}
                                    {canControl && !r.paid && (
                                        <TableActions
                                            className="py-0"
                                            disabled={locked}
                                            disabledTitle={lockedTitle}
                                            onEdit={() => onEdit(r.target)}
                                            onDelete={() => onDelete(r.target)}
                                        />
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
    )
}
