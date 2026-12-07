import type { ReactNode } from "react"
import { ArrowRightLeft, Check, Download, MapPinned, Plus, Route } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { isVirtualRow } from "./reys-rows"
import type { ManagerOrders } from '@/types/managers'

type LockProps = { locked: boolean; lockedTitle?: string | undefined }

export function ReysHeadActions({ canReorder, locked, lockedTitle, openGpsRebuild, openLogisticsImport, handleAdd }: LockProps & {
    canReorder: boolean
    openGpsRebuild: () => void
    openLogisticsImport: () => void
    handleAdd: () => void
}) {
    const { t } = useTranslation()
    return (
    <div className="flex flex-wrap items-center gap-2">
        {canReorder && (
            <Button variant="outline" title={t("reys_order.rebuild_title")} onClick={openGpsRebuild}>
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

export function ReysGpsMarkButton({ order, locked, lockedTitle, onMark }: LockProps & { order: ManagerOrders; onMark: (order: ManagerOrders) => void }) {
    const { t } = useTranslation()
    return (
        <Button
            size="sm"
            variant="ghost"
            className="h-3 p-0"
            title={lockedTitle ?? t("gps_mark.title")}
            disabled={locked}
            icon={<MapPinned className="text-emerald-600" size={16} />}
            onClick={(e) => {
                e.stopPropagation()
                onMark(order)
            }}
        />
    )
}

export function reysRowAction({ order, hasControl, locked, lockedTitle, swapCell, onApprove, onMove, onMark }: LockProps & {
    order: ManagerOrders
    hasControl: boolean
    swapCell: (order: ManagerOrders) => ReactNode
    onApprove: (order: ManagerOrders) => void
    onMove: (order: ManagerOrders) => void
    onMark: (order: ManagerOrders) => void
}) {
    if (isVirtualRow(order)) return null
    if (!hasControl) return swapCell(order)
    if (order.trip_confirmed === false) {
        return <ReysApproveButton order={order} locked={locked} lockedTitle={lockedTitle} onApprove={onApprove} />
    }
    return (
        <span className="inline-flex items-center gap-2">
            <ReysMoveButton order={order} locked={locked} lockedTitle={lockedTitle} onMove={onMove} />
            {order.activity === 1 && order.type === 1 && (
                <ReysGpsMarkButton order={order} locked={locked} lockedTitle={lockedTitle} onMark={onMark} />
            )}
            {swapCell(order)}
        </span>
    )
}
