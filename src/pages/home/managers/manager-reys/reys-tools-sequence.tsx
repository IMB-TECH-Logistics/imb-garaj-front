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
import { GPS_SEQUENCE_MODAL_KEY, fmt, errorText, useRefreshTrip } from "./reys-tools-shared"

export type SequenceRow = {
    order: number
    route: string
    moved: boolean
    will_change: boolean
    old_loading: string | null
    old_completed: string | null
    new_loading: string
    new_completed: string
}

export type SequencePlan = {
    trusted: boolean
    locked: boolean
    breaks_before: number
    breaks_after: number
    moved: number[]
    rows: SequenceRow[]
    unresolved: { order: number; route: string }[]
    skipped: { order: number; route: string; reason: string }[]
    applied: number
}
export function GpsSequenceModal({ tripId }: { tripId?: string | undefined }) {
    const { t } = useTranslation()
    const refresh = useRefreshTrip()
    const { closeModal, isOpen } = useModal(GPS_SEQUENCE_MODAL_KEY)
    const { mutate, isPending } = usePost<unknown, SequencePlan>({})
    const [plan, setPlan] = useState<SequencePlan | null>(null)
    const [error, setError] = useState<string | null>(null)

    const run = (apply: boolean) => {
        if (!tripId) return
        setError(null)
        mutate(
            `${MANAGERS_TRIPS}/${tripId}/gps-sequence`,
            { apply },
            {
                onSuccess: (data: SequencePlan) => {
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

    const canApply = !!plan && plan.trusted && !plan.locked && plan.rows.some((r) => r.will_change)

    return (
        <Modal size="max-w-3xl" modalKey={GPS_SEQUENCE_MODAL_KEY} titleInChildren>
            <div className="flex flex-col gap-4">
                <DialogHeader>
                    <DialogTitle className="font-normal">{t("reys_order.gps_title")}</DialogTitle>
                    <DialogDescription>{t("reys_order.gps_hint")}</DialogDescription>
                </DialogHeader>

                {isPending && !plan && <p className="text-sm text-muted-foreground">{t("reys_order.gps_loading")}</p>}
                {error && <p className="text-sm text-destructive">{error}</p>}

                {plan && (
                    <>
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                            {plan.moved.length === 0 ? (
                                <Badge variant="secondary">{t("reys_order.gps_ok")}</Badge>
                            ) : plan.trusted ? (
                                <Badge className="bg-green-600 text-white">{t("reys_order.gps_trusted")}</Badge>
                            ) : (
                                <Badge variant="destructive">{t("reys_order.gps_untrusted")}</Badge>
                            )}
                            <span className="text-muted-foreground">
                                {t("reys_order.breaks", { before: plan.breaks_before, after: plan.breaks_after })}
                            </span>
                            {plan.locked && <Badge variant="outline">{t("trips.reys_cols.trip_locked")}</Badge>}
                        </div>

                        <div className="max-h-[50vh] overflow-auto rounded border">
                            <table className="w-full text-sm">
                                <thead className="bg-muted/50 text-left">
                                    <tr>
                                        <th className="p-2">#</th>
                                        <th className="p-2">{t("reys_order.route")}</th>
                                        <th className="p-2">{t("reys_order.loading")}</th>
                                        <th className="p-2">{t("reys_order.completed")}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {plan.rows.map((row, i) => (
                                        <tr key={row.order} className={row.moved ? "bg-amber-500/10 font-medium" : ""}>
                                            <td className="p-2">{i + 1}</td>
                                            <td className="p-2">
                                                {row.route} <span className="text-muted-foreground">#{row.order}</span>
                                            </td>
                                            <td className="p-2 whitespace-nowrap">
                                                {row.will_change ? (
                                                    <>
                                                        <s className="text-muted-foreground">{fmt(row.old_loading)}</s> → {fmt(row.new_loading)}
                                                    </>
                                                ) : (
                                                    fmt(row.old_loading)
                                                )}
                                            </td>
                                            <td className="p-2 whitespace-nowrap">
                                                {row.will_change ? (
                                                    <>
                                                        <s className="text-muted-foreground">{fmt(row.old_completed)}</s> → {fmt(row.new_completed)}
                                                    </>
                                                ) : (
                                                    fmt(row.old_completed)
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {plan.unresolved.length + plan.skipped.length > 0 && (
                            <div className="text-xs text-muted-foreground">
                                <p className="font-medium">{t("reys_order.not_checked")}</p>
                                {plan.unresolved.map((r) => (
                                    <p key={r.order}>
                                        #{r.order} {r.route} — {t("reys_order.no_gps_match")}
                                    </p>
                                ))}
                                {plan.skipped.map((r) => (
                                    <p key={r.order}>
                                        #{r.order} {r.route} — {r.reason}
                                    </p>
                                ))}
                            </div>
                        )}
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
