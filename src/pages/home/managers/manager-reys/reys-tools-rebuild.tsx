import Modal from "@/components/custom/modal"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { MANAGERS_TRIPS } from "@/constants/api-endpoints"
import { useModal } from "@/hooks/useModal"
import { usePost } from "@/hooks/usePost"
import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { GPS_REBUILD_MODAL_KEY, fmt, errorText, useRefreshTrip } from "./reys-tools-shared"

export type RebuildRow = {
    order: number
    route: string
    found: boolean
    reason: string | null
    will_change: boolean
    moved: boolean
    km: number | null
    set_load: boolean
    set_unload: boolean
    old_loading: string | null
    new_loading: string | null
    old_in_transit: string | null
    new_in_transit: string | null
    old_unloading: string | null
    new_unloading: string | null
    old_completed: string | null
    new_completed: string | null
}

export type RebuildPlan = {
    locked: boolean
    rows: RebuildRow[]
    applied: number
    found: number
    total: number
    sequence: { trusted: boolean; moved: number[]; breaks_before: number; breaks_after: number; error: string | null }
}

/** GPS to'xtash joylari bo'yicha aylanmani qayta tiklash: ko'rish → qo'llash. */
export function GpsRebuildModal({ tripId }: { tripId?: string | undefined }) {
    const { t } = useTranslation()
    const refresh = useRefreshTrip()
    const { closeModal, isOpen } = useModal(GPS_REBUILD_MODAL_KEY)
    const { mutate, isPending } = usePost<unknown, RebuildPlan>({})
    const [plan, setPlan] = useState<RebuildPlan | null>(null)
    const [error, setError] = useState<string | null>(null)

    const run = (apply: boolean) => {
        if (!tripId) return
        setError(null)
        mutate(
            `${MANAGERS_TRIPS}/${tripId}/gps-rebuild`,
            { apply },
            {
                onSuccess: (data: RebuildPlan) => {
                    setPlan(data)
                    if (apply) {
                        toast.success(t("reys_order.applied", { count: data.applied }))
                        refresh()
                        closeModal()
                    }
                },
                onError: (e: unknown) => setError(errorText(e, t("reys_order.gps_error"))),
            },
        )
    }

    useEffect(() => {
        if (isOpen) {
            setPlan(null)
            run(false)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen, tripId])

    const changes = plan?.rows.filter((r) => r.will_change).length ?? 0
    const canApply = !!plan && changes > 0
    const cell = (row: RebuildRow, oldValue: string | null, newValue: string | null) =>
        row.will_change && newValue ? (
            <>
                <s className="text-muted-foreground">{fmt(oldValue)}</s>
                <br />
                {fmt(newValue)}
            </>
        ) : (
            fmt(oldValue)
        )

    return (
        <Modal size="max-w-5xl" modalKey={GPS_REBUILD_MODAL_KEY} titleInChildren>
            <div className="flex flex-col gap-4">
                <DialogHeader>
                    <DialogTitle className="font-normal">{t("reys_order.rebuild_title")}</DialogTitle>
                    <DialogDescription>{t("reys_order.rebuild_hint")}</DialogDescription>
                </DialogHeader>

                {isPending && !plan && <p className="text-sm text-muted-foreground">{t("reys_order.gps_loading")}</p>}
                {error && <p className="text-sm text-destructive">{error}</p>}

                {plan && (
                    <>
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                            {plan.sequence.error ? (
                                <Badge variant="outline">{plan.sequence.error}</Badge>
                            ) : plan.sequence.trusted ? (
                                <>
                                    <Badge className="bg-green-600 text-white">{t("reys_order.gps_trusted")}</Badge>
                                    <span className="text-muted-foreground">
                                        {t("reys_order.breaks", { before: plan.sequence.breaks_before, after: plan.sequence.breaks_after })}
                                    </span>
                                </>
                            ) : plan.sequence.moved.length > 0 ? (
                                <Badge variant="destructive">{t("reys_order.gps_untrusted")}</Badge>
                            ) : (
                                <Badge variant="secondary">{t("reys_order.gps_ok")}</Badge>
                            )}
                            <Badge variant="secondary">{t("reys_order.rebuild_found", { found: plan.found, total: plan.total })}</Badge>
                            <span className="text-muted-foreground">{t("reys_order.rebuild_changes", { count: changes })}</span>
                            {plan.locked && <Badge variant="outline">{t("trips.reys_cols.trip_locked")}</Badge>}
                        </div>
                        <div className="max-h-[55vh] overflow-auto rounded border">
                            <table className="w-full text-sm">
                                <thead className="bg-muted/50 text-left">
                                    <tr>
                                        <th className="p-2">{t("reys_order.route")}</th>
                                        <th className="p-2">{t("reys_order.loading")}</th>
                                        <th className="p-2">{t("reys_order.rebuild_departed")}</th>
                                        <th className="p-2">{t("reys_order.rebuild_unloading")}</th>
                                        <th className="p-2">{t("reys_order.completed")}</th>
                                        <th className="p-2">km</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {plan.rows.map((row) => (
                                        <tr key={row.order} className={!row.found ? "bg-destructive/5" : row.will_change ? "bg-amber-500/10" : ""}>
                                            <td className="p-2">
                                                {row.route} <span className="text-muted-foreground">#{row.order}</span>
                                                {row.moved && <div className="text-xs text-green-600">{t("reys_order.rebuild_moved")}</div>}
                                                {!row.found && <div className="text-xs text-destructive">{row.reason}</div>}
                                                {(row.set_load || row.set_unload) && (
                                                    <div className="text-xs text-muted-foreground">{t("reys_order.rebuild_point")}</div>
                                                )}
                                            </td>
                                            <td className="p-2 whitespace-nowrap">{cell(row, row.old_loading, row.new_loading)}</td>
                                            <td className="p-2 whitespace-nowrap">{cell(row, row.old_in_transit, row.new_in_transit)}</td>
                                            <td className="p-2 whitespace-nowrap">{cell(row, row.old_unloading, row.new_unloading)}</td>
                                            <td className="p-2 whitespace-nowrap">{cell(row, row.old_completed, row.new_completed)}</td>
                                            <td className="p-2 whitespace-nowrap">{row.km != null ? Math.round(row.km) : "—"}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}

                <DialogFooter>
                    <Button type="button" variant="outline" onClick={closeModal}>
                        {t("actions.cancel")}
                    </Button>
                    <Button type="button" disabled={!canApply || isPending} loading={isPending && !!plan} onClick={() => run(true)}>
                        {t("reys_order.apply")}
                    </Button>
                </DialogFooter>
            </div>
        </Modal>
    )
}
