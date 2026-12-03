import TableActions from "@/components/custom/table-actions"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Check, RotateCcw, X } from "lucide-react"
import { useTranslation } from "react-i18next"
import { KassaRequest, KassaTx, KIND_DIR, KV2_REQUESTS, STATUS } from "./api"
import { KassaRow } from "./kassa-rows"

export const KassaRowAction = ({ row, cashier, isPending, act, openDetail, onEdit, onDelete, onReverse, onReject, onPay }: {
    row: KassaRow
    cashier: boolean
    isPending: boolean
    act: (url: string, ok: string) => void
    openDetail: (r: KassaRow) => void
    onEdit: (r: KassaTx) => void
    onDelete: (r: KassaTx) => void
    onReverse: (r: KassaTx) => void
    onReject: (r: KassaRequest) => void
    onPay: (r: KassaRequest) => void
}) => {
    const { t } = useTranslation()
        const q = row.req
        if (q && q.status === STATUS.REJECTED) {
            return (
                <div className="flex flex-col items-end gap-1">
                    <div className="flex items-center gap-1">
                        <Badge variant="destructive" className="w-fit whitespace-nowrap">{t("kassa.status_rejected")}</Badge>
                        <Button size="sm" variant="outline" className="h-8 gap-1" disabled={isPending} onClick={() => act(`${KV2_REQUESTS}/${q.id}/unreject`, t("fin.kv2.unreject_done"))}>
                            <RotateCcw size={14} />
                            {t("fin.kv2.return_btn")}
                        </Button>
                    </div>
                    {q.rejected_comment && <span className="text-xs text-muted-foreground max-w-56 text-right">{q.rejected_comment}</span>}
                </div>
            )
        }
        if (q) {
            if (cashier) {
                const out = KIND_DIR[q.kind] === "out"
                return (
                    <div className="flex flex-col items-end gap-1">
                        <div className="flex items-center gap-1">
                            <Button size="sm" className="h-8 gap-1" disabled={isPending} onClick={() => (q.close ? openDetail(row) : onPay(q))}>
                                <Check size={16} />
                                {out ? t("vst.gave") : t("fin.kv2.received")}
                            </Button>
                            <Button size="sm" variant="destructive" className="h-8 gap-1" onClick={() => onReject(q)}>
                                <X size={16} />
                                {t("kassa.reject")}
                            </Button>
                        </div>
                    </div>
                )
            }
            return (
                <div className="flex items-center gap-2 justify-end">
                    <Badge variant="orange" className="w-fit whitespace-nowrap">{t("status.pending")}</Badge>
                </div>
            )
        }
        const r: KassaTx = row
        if (r.reversed)
            return (
                <div className="flex flex-col items-end gap-0.5">
                    <Badge variant="secondary" className="w-fit whitespace-nowrap">{t("kassa.status_rollback")}</Badge>
                    <span className="text-xs text-muted-foreground max-w-48 text-right">{r.reversed.reason}</span>
                </div>
            )
        if (!cashier) return null
        if (r.can_edit) return <TableActions onEdit={() => onEdit(r)} onDelete={() => onDelete(r)} />
        if (r.can_reverse) return <TableActions onUndo={() => onReverse(r)} />
        return null
}
