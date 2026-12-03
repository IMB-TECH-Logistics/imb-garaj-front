import { ArrowRightLeft, Check, Download, Plus, Route } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import type { ManagerOrders } from '@/types/managers'

type LockProps = { locked: boolean; lockedTitle?: string | undefined }

export function ReysHeadActions({ canReorder, locked, lockedTitle, openGpsSequence, openGpsRebuild, openLogisticsImport, handleAdd }: LockProps & {
    canReorder: boolean
    openGpsSequence: () => void
    openGpsRebuild: () => void
    openLogisticsImport: () => void
    handleAdd: () => void
}) {
    const { t } = useTranslation()
    return (
    <div className="flex flex-wrap items-center gap-2">
        {canReorder && (
            <Button variant="outline" disabled={locked} title={lockedTitle ?? t("reys_order.gps_title")} onClick={openGpsSequence}>
                <Route size={16} />
                {t("reys_order.gps_button")}
            </Button>
        )}
        {canReorder && (
            <Button variant="outline" disabled={locked} title={lockedTitle ?? t("reys_order.rebuild_title")} onClick={openGpsRebuild}>
                <Route size={16} />
                {t("reys_order.rebuild_button")}
            </Button>
        )}
        {canReorder && (
            <Button variant="outline" title={t("reys_order.import_title")} onClick={openLogisticsImport}>
                <Download size={16} />
                {t("reys_order.import_button")}
            </Button>
        )}
        <Button disabled={locked} title={lockedTitle} onClick={handleAdd}>
            <Plus size={16} />
            {t("actions.add")}
        </Button>
    </div>
    )
}

export function ReysApproveButton({ order, locked, lockedTitle, onApprove }: LockProps & { order: ManagerOrders; onApprove: (order: ManagerOrders) => void }) {
    const { t } = useTranslation()
    return (
        <Button
            size="sm"
            variant="ghost"
            className="h-3 p-0"
            title={lockedTitle ?? t("reys_confirm.approve")}
            disabled={locked}
            icon={<Check className="text-green-600" size={16} />}
            onClick={(e) => {
                e.stopPropagation()
                onApprove(order)
            }}
        />
    )
}

export function ReysMoveButton({ order, locked, lockedTitle, onMove }: LockProps & { order: ManagerOrders; onMove: (order: ManagerOrders) => void }) {
    const { t } = useTranslation()
    return (
        <Button
            size="sm"
            variant="ghost"
            className="h-3 p-0"
            title={lockedTitle ?? t("reys_move.title")}
            disabled={locked}
            icon={<ArrowRightLeft className="text-blue-600" size={16} />}
            onClick={(e) => {
                e.stopPropagation()
                onMove(order)
            }}
        />
    )
}
