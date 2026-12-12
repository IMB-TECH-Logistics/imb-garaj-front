import TableActions from "@/components/custom/table-actions"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { formatMoney } from "@/lib/format-money"
import { cn } from "@/lib/utils"
import { useTranslation } from "react-i18next"
import { FinanceRow } from "./types"
import { PendingSalaryRow } from "./use-close-preview"
import { useSalaryWaive } from "./use-salary-waive"

export function PendingSalaryList({ rows, flows, tripId, canControl, locked, lockedTitle, onEdit }: {
    rows: PendingSalaryRow[]
    flows: FinanceRow[]
    tripId?: number | undefined
    canControl: boolean
    locked: boolean
    lockedTitle?: string | undefined
    onEdit: (row: FinanceRow) => void
}) {
    const { t } = useTranslation()
    const { waive, restore, pending } = useSalaryWaive(tripId)
    return (
        <div className="mt-4 flex flex-col divide-y rounded-md border">
            {rows.map((r) => {
                const flow = r.waived ? undefined : flows.find((f) => Number(f.order) === r.order)
                return (
                <div key={r.key} className="flex items-center gap-3 px-3 py-2 text-sm">
                    <span className={cn("whitespace-nowrap font-medium tabular-nums", r.waived ? "text-muted-foreground" : "text-red-500")}>
                        {r.waived ? formatMoney(0) : `-${formatMoney(r.amount)}`}
                    </span>
                    <span className="flex-1">{r.route}</span>
                    {flow?.comment && <span className="text-muted-foreground">{flow.comment}</span>}
                    <span className="whitespace-nowrap text-muted-foreground">{r.date ? r.date.slice(0, 10) : "—"}</span>
                    {r.waived && <Badge variant="outline" className="h-5 px-1.5">{t("trips.kirim.no_salary")}</Badge>}
                    {canControl && flow && <TableActions className="py-0" disabled={locked} disabledTitle={lockedTitle} onEdit={() => onEdit(flow)} />}
                    {canControl && r.canWaive && (
                        <Button
                            size="sm"
                            variant="outline"
                            disabled={locked || pending}
                            title={lockedTitle}
                            onClick={() => (r.waived ? restore(r.order!) : waive(r.order!))}
                        >
                            {r.waived ? t("trips.kirim.restore_salary") : t("trips.kirim.no_salary")}
                        </Button>
                    )}
                </div>
                )
            })}
        </div>
    )
}
