import { Button } from "@/components/ui/button"
import TableActions from "@/components/custom/table-actions"
import { Check, RotateCcw, X } from "lucide-react"
import { useTranslation } from "react-i18next"
import { KassaRequest, KassaTrip, KassaTx, STATUS } from "./api"
import { requestRow } from "./kassa-rows"

export const TripRowAction = ({ tr, cashier, posting, unreject, onPay, onReject, onReverse, openDetail }: {
    tr: KassaTrip
    cashier: boolean
    posting: boolean
    unreject: (q: KassaRequest) => void
    onPay: (r: KassaRequest) => void
    onReject: (r: KassaRequest) => void
    onReverse: (r: KassaTx) => void
    openDetail: (tr: KassaTrip) => void
}) => {
    const { t } = useTranslation()
    const undoBtn = (q: KassaRequest) => (
        <Button size="sm" variant="outline" className="h-8 gap-1" disabled={posting} onClick={() => unreject(q)}>
            <RotateCcw size={14} />
            {t("fin.kv2.undo_reject")}
        </Button>
    )
        const av = tr.avans_request
        if (av && av.status === STATUS.REJECTED && tr.status !== "yopilmoqda") return av.can_unreject ? undoBtn(av) : null
        if (tr.status === "rad_etildi" && tr.close_request?.can_unreject) return undoBtn(tr.close_request)
        if (av && cashier && av.status !== STATUS.REJECTED) {
            return (
                <div className="flex flex-col items-end gap-1">
                    <div className="flex items-center gap-1">
                        <Button size="sm" className="h-8 gap-1" onClick={() => onPay(av)}>
                            <Check size={16} />
                            {t("fin.kv2.give_advance_btn")}
                        </Button>
                        <Button size="sm" variant="destructive" className="h-8 gap-1" onClick={() => onReject(av)}>
                            <X size={16} />
                            {t("kassa.reject")}
                        </Button>
                    </div>
                </div>
            )
        }
        if (tr.status === "yopildi") {
            const q = tr.close_request
            return q?.reverse_tx ? <TableActions onUndo={() => onReverse({ ...requestRow(q), id: q.reverse_tx as number })} /> : null
        }
        const ready = tr.status === "yopilmoqda"
        const closeBtn = (
            <Button
                size="sm"
                variant={ready ? "default" : "outline"}
                className="h-8"
                disabled={!ready || !cashier}
                title={ready ? t("fin.kv2.title_view_confirm") : tr.status === "rad_etildi" ? t("fin.kv2.title_operator_fix") : t("fin.kv2.title_manager_unfinished")}
                onClick={() => openDetail(tr)}
            >
                {t("fin.kv2.close_btn")}
            </Button>
        )
        // Avans rad etilgan, lekin reys yopishga tayyor — «Yopish» ham ko'rinsin (GARAJ-06-KASSA-02)
        if (av && av.status === STATUS.REJECTED && av.can_unreject) return <div className="flex items-center justify-end gap-1">{undoBtn(av)}{closeBtn}</div>
        return closeBtn
}
