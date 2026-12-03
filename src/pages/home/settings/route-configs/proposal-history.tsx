import Modal from "@/components/custom/modal"
import { COMMON_DIRECTIONS } from "@/constants/api-endpoints"
import { useHasAction } from "@/constants/useUser"
import { formatMoney } from "@/lib/format-money"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { useGlobalStore } from "@/store/global-store"
import { format } from "date-fns"
import { Check, SquarePen, X } from "lucide-react"
import { useTranslation } from "react-i18next"
import { PendingProposal, PROPOSAL_STATUS, EDIT_MODAL, STORE_KEY, HISTORY_MODAL, HISTORY_KEY, useProposalActions } from "./proposal-shared"

export const money = (v?: string | number | null) => (v == null || v === "" ? "—" : formatMoney(Number(v)))
export const day = (v?: string | null) => (v ? format(new Date(v), "dd/MM/yyyy") : "—")
export const moment = (v?: string | null) => (v ? format(new Date(v), "dd/MM/yyyy HH:mm") : "—")

export type HistoryTarget = { directionId: number; currentPrice?: string | number | null | undefined }

export const HistoryList = () => {
    const { t } = useTranslation()
    const { getData, setData } = useGlobalStore()
    const target = getData<HistoryTarget>(HISTORY_KEY)
    const canControl = useHasAction("settings_directions_control")
    const { approve, reject, busy } = useProposalActions()
    const { openModal: openEdit } = useModal(EDIT_MODAL)
    const { data, isLoading } = useGet<PendingProposal[]>(`${COMMON_DIRECTIONS}/${target?.directionId}/proposals`, {
        enabled: !!target?.directionId,
        options: { staleTime: 0 },
    })
    if (!target) return null
    const rows = data ?? []
    const statusText = (s?: number) =>
        s === PROPOSAL_STATUS.APPROVED
            ? t("form.dm_proposal_st_approved")
            : s === PROPOSAL_STATUS.REJECTED
              ? t("form.dm_proposal_st_rejected")
              : t("form.dm_proposal_st_pending")
    const statusCls = (s?: number) =>
        s === PROPOSAL_STATUS.APPROVED ? "text-green-600" : s === PROPOSAL_STATUS.REJECTED ? "text-destructive" : "text-amber-600"

    return (
        <div className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">{t("form.dm_proposal_history_hint")}</p>
            <div className="overflow-x-auto rounded-md border">
                <table className="w-full text-sm">
                    <thead className="bg-muted/50 text-xs text-muted-foreground">
                        <tr>
                            <th className="px-2 py-1.5 text-left font-medium">{t("form.dm_proposal_col_created")}</th>
                            <th className="px-2 py-1.5 text-left font-medium">{t("form.dm_proposal_valid_from")}</th>
                            <th className="px-2 py-1.5 text-right font-medium">{t("form.dm_proposal_col_api")}</th>
                            <th className="px-2 py-1.5 text-right font-medium">{t("form.dm_proposal_col_percent")}</th>
                            <th className="px-2 py-1.5 text-right font-medium">{t("form.amount")}</th>
                            <th className="px-2 py-1.5 text-left font-medium">{t("form.dm_proposal_col_status")}</th>
                            <th className="px-2 py-1.5" />
                        </tr>
                    </thead>
                    <tbody>
                        {isLoading && (
                            <tr>
                                <td colSpan={7} className="px-2 py-4 text-center text-muted-foreground">
                                    …
                                </td>
                            </tr>
                        )}
                        {rows.map((p) => {
                            const pending = p.status === PROPOSAL_STATUS.PENDING
                            const approved = p.status === PROPOSAL_STATUS.APPROVED
                            const shown = approved && p.approved_price != null ? p.approved_price : p.price
                            const from = approved && p.approved_valid_from ? p.approved_valid_from : p.valid_from
                            return (
                                <tr key={p.id} className="border-t">
                                    <td className="whitespace-nowrap px-2 py-1.5">{moment(p.created)}</td>
                                    <td className="whitespace-nowrap px-2 py-1.5">{day(from)}</td>
                                    <td className="whitespace-nowrap px-2 py-1.5 text-right">{money(p.api_price)}</td>
                                    <td className="whitespace-nowrap px-2 py-1.5 text-right">
                                        {p.percent == null ? "—" : `${Number(p.percent)}%`}
                                    </td>
                                    <td className="whitespace-nowrap px-2 py-1.5 text-right font-medium">{money(shown)}</td>
                                    <td className={`whitespace-nowrap px-2 py-1.5 ${statusCls(p.status)}`}>
                                        {statusText(p.status)}
                                        {!pending && p.decided_by_name ? (
                                            <span className="block text-xs text-muted-foreground">
                                                {p.decided_by_name} · {moment(p.decided_at)}
                                            </span>
                                        ) : null}
                                    </td>
                                    <td className="whitespace-nowrap px-2 py-1.5 text-right">
                                        {pending && canControl ? (
                                            <div className="inline-flex items-center gap-0.5">
                                                <button
                                                    type="button"
                                                    disabled={busy}
                                                    title={t("form.dm_proposal_approve")}
                                                    className="inline-flex size-6 items-center justify-center rounded text-green-600 hover:bg-green-500/15 disabled:opacity-50"
                                                    onClick={() => approve(p.id, {})}
                                                >
                                                    <Check size={15} strokeWidth={2.5} />
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={busy}
                                                    title={t("form.dm_proposal_edit")}
                                                    className="inline-flex size-6 items-center justify-center rounded text-primary hover:bg-primary/15 disabled:opacity-50"
                                                    onClick={() => {
                                                        setData(STORE_KEY, {
                                                            directionId: target.directionId,
                                                            proposal: p,
                                                            currentPrice: target.currentPrice,
                                                        })
                                                        openEdit()
                                                    }}
                                                >
                                                    <SquarePen size={14} />
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={busy}
                                                    title={t("form.dm_proposal_reject")}
                                                    className="inline-flex size-6 items-center justify-center rounded text-destructive hover:bg-destructive/15 disabled:opacity-50"
                                                    onClick={() => {
                                                        if (window.confirm(t("form.dm_proposal_reject_confirm"))) reject(p.id)
                                                    }}
                                                >
                                                    <X size={15} strokeWidth={2.5} />
                                                </button>
                                            </div>
                                        ) : null}
                                    </td>
                                </tr>
                            )
                        })}
                        {!isLoading && !rows.length && (
                            <tr>
                                <td colSpan={7} className="px-2 py-4 text-center text-muted-foreground">
                                    {t("form.dm_proposal_history_empty")}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    )
}
export const ProposalHistoryModal = () => {
    const { t } = useTranslation()
    return (
        <Modal title={t("form.dm_proposal_history")} modalKey={HISTORY_MODAL} size="max-w-4xl">
            <HistoryList />
        </Modal>
    )
}
