import { moneyPayload } from "@/lib/money-payload"
import { FormDatePicker } from "@/components/form/date-picker"
import { FormNumberInput } from "@/components/form/number-input"
import Modal from "@/components/custom/modal"
import { Button } from "@/components/ui/button"
import { useHasAction } from "@/constants/useUser"
import { formatMoneyText } from "@/lib/format-money"
import { useModal } from "@/hooks/useModal"
import { useGlobalStore } from "@/store/global-store"
import { format } from "date-fns"
import { Check, History, SquarePen, X } from "lucide-react"
import { useEffect } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { proposalEditSchema } from "@/lib/form-schemas/settings-simple"
import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { ProposalTarget, EDIT_MODAL, STORE_KEY, HISTORY_MODAL, HISTORY_KEY, useProposalActions } from "./proposal-shared"

export { PROPOSAL_STATUS } from "./proposal-shared"
export { ProposalHistoryModal } from "./proposal-history"
export type { PendingProposal } from "./proposal-shared"
export const ProposalBadge = ({
    directionId,
    proposal,
    currentPrice,
    count = 1,
}: ProposalTarget & { count?: number | undefined }) => {
    const { t } = useTranslation()
    const canControl = useHasAction("settings_directions_control")
    const { approve, reject, busy } = useProposalActions()
    const { openModal } = useModal(EDIT_MODAL)
    const { openModal: openHistory } = useModal(HISTORY_MODAL)
    const { setData } = useGlobalStore()
    const showHistory = () => {
        setData(HISTORY_KEY, { directionId, currentPrice })
        openHistory()
    }
    const when = proposal.created ? format(new Date(proposal.created), "dd/MM/yyyy HH:mm") : ""

    return (
        canControl ? (
            <div
                className="ml-auto inline-flex shrink-0 items-center gap-0.5 rounded-md border border-amber-400/60 bg-amber-500/10 p-0.5"
                onClick={(e) => e.stopPropagation()}
            >
                {count > 1 ? (
                    <button
                        type="button"
                        title={t("form.dm_proposal_history")}
                        className="inline-flex h-6 items-center gap-1 rounded px-1.5 text-xs font-medium text-amber-700 transition-colors hover:bg-amber-500/15 dark:text-amber-400"
                        onClick={showHistory}
                    >
                        <History size={14} />
                        {t("form.dm_proposal_count", { count })}
                    </button>
                ) : (
                <>
                <button
                    type="button"
                    disabled={busy}
                    title={`${t("form.dm_proposal_approve")}. ${t("form.dm_proposal_hint", { when })}${proposal.valid_from ? ` ${t("form.dm_proposal_from", { date: format(new Date(proposal.valid_from), "dd/MM/yyyy") })}` : ""}`}
                    className="inline-flex size-6 items-center justify-center rounded text-green-600 transition-colors hover:bg-green-500/15 disabled:opacity-50"
                    onClick={() => approve(proposal.id, {})}
                >
                    <Check size={15} strokeWidth={2.5} />
                </button>
                <button
                    type="button"
                    disabled={busy}
                    title={t("form.dm_proposal_edit")}
                    className="inline-flex size-6 items-center justify-center rounded text-primary transition-colors hover:bg-primary/15 disabled:opacity-50"
                    onClick={() => {
                        setData(STORE_KEY, { directionId, proposal, currentPrice })
                        openModal()
                    }}
                >
                    <SquarePen size={14} />
                </button>
                <button
                    type="button"
                    disabled={busy}
                    title={t("form.dm_proposal_reject")}
                    className="inline-flex size-6 items-center justify-center rounded text-destructive transition-colors hover:bg-destructive/15 disabled:opacity-50"
                    onClick={() => {
                        if (window.confirm(t("form.dm_proposal_reject_confirm"))) reject(proposal.id)
                    }}
                >
                    <X size={15} strokeWidth={2.5} />
                </button>
                <button
                    type="button"
                    title={t("form.dm_proposal_history")}
                    className="inline-flex size-6 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-muted"
                    onClick={showHistory}
                >
                    <History size={14} />
                </button>
                </>
                )}
            </div>
        ) : null
    )
}

const EditForm = () => {
    const { t } = useTranslation()
    const { getData } = useGlobalStore()
    const target = getData<ProposalTarget>(STORE_KEY)
    const { closeModal } = useModal(EDIT_MODAL)
    const { approve, busy } = useProposalActions()
    const form = useForm<{ price: number | ""; valid_from: string }>({
        resolver: zodResolver(proposalEditSchema(t)) as never,
        defaultValues: { price: "", valid_from: "" },
    })
    useEffect(() => {
        if (target)
            form.reset({
                price: Number(target.proposal.price),
                valid_from: target.proposal.valid_from ?? "",
            })
    }, [target, form])
    if (!target) return null

    return (
        <form
            className="flex flex-col gap-3"
            onSubmit={form.handleSubmit((v) =>
                approve(
                    target.proposal.id,
                    { price: moneyPayload(v.price), ...(v.valid_from ? { valid_from: v.valid_from } : {}) },
                    closeModal,
                ),
            )}
        >
            <p className="text-sm text-muted-foreground">
                {t("form.dm_proposal_edit_hint", {
                    incoming: formatMoneyText(Number(target.proposal.price)),
                })}
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FormNumberInput
                    required
                    control={form.control}
                    name="price"
                    label={t("form.amount")}
                    thousandSeparator=" "
                    decimalScale={0}
                    allowNegative={false}
                />
                <FormDatePicker fullWidth control={form.control} name="valid_from" label={t("form.dm_proposal_valid_from")} />
            </div>
            <div className="flex justify-end">
                <Button className="min-w-32" type="submit" loading={busy}>
                    {t("form.dm_proposal_save_approve")}
                </Button>
            </div>
        </form>
    )
}

export const ProposalEditModal = () => {
    const { t } = useTranslation()
    return (
        <Modal title={t("form.dm_proposal_edit")} modalKey={EDIT_MODAL} size="max-w-lg">
            <EditForm />
        </Modal>
    )
}
