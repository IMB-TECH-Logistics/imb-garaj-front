import { moneyPayload } from "@/lib/money-payload"
import { advanceReturnResolver, salaryRequestResolver } from "@/lib/form-schemas/h2"
import Modal from "@/components/custom/modal"
import { FormDatePicker } from "@/components/form/date-picker"
import { FormNumberInput } from "@/components/form/number-input"
import FormTextarea from "@/components/form/textarea"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { usePatch } from "@/hooks/usePatch"
import { usePost } from "@/hooks/usePost"
import { formatDateTime } from "@/lib/format-date"
import { formatMoney, formatMoneyText } from "@/lib/format-money"
import { History } from "lucide-react"
import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { useTranslation, Trans } from "react-i18next"
import { toast } from "sonner"
import { REQUESTS, RowExtras, dayOf, errorText, useRefreshFinance } from "./row-extras-utils"
import { HistoryDialog } from "./advance-change-modals"

export { ADVANCE_ACTION } from "./row-extras-utils"
export { ADVANCE_EDIT_MODAL, ADVANCE_DELETE_MODAL, AdvanceChangeModals } from "./advance-change-modals"
export type { RowExtras } from "./row-extras-utils"
export function RowMarks({ row }: { row: RowExtras }) {
    const { t } = useTranslation()
    const [open, setOpen] = useState(false)
    const pending = row.pending_change
    return (
        <>
            {!!row.history_count && (
                <button
                    type="button"
                    title={t("trips.row.history")}
                    className="text-muted-foreground hover:text-primary"
                    onClick={(e) => {
                        e.stopPropagation()
                        setOpen(true)
                    }}
                >
                    <History size={15} />
                </button>
            )}
            {pending && (
                <Badge variant="orange" className="w-fit whitespace-nowrap">
                    {pending.type === "delete" ?
                        t("trips.row.pending_delete")
                    : pending.type === "return" ?
                        t("trips.row.pending_return", { amount: formatMoneyText(Number(pending.amount ?? 0)) })
                    :   t("trips.row.pending_edit", { amount: formatMoneyText(Number(pending.amount ?? 0)) })}
                </Badge>
            )}
            {open && <HistoryDialog id={row.id} onClose={() => setOpen(false)} />}
        </>
    )
}

export const SALARY_REQUEST_MODAL = "salary-request"

export type ExtraSalaryEditRow = { id: number; amount: number | string; comment: string | null; created: string }

export function SalaryRequestModal({ tripId, editRow, onDone }: { tripId?: number | undefined; driverId?: number | undefined; editRow?: ExtraSalaryEditRow | null | undefined; onDone?: (() => void) | undefined }) {
    const { t } = useTranslation()
    const modal = useModal(SALARY_REQUEST_MODAL)
    const refresh = useRefreshFinance()
    const { mutate, isPending } = usePost({ meta: { skipGlobalError: true } })
    const { mutate: patch, isPending: isPatching } = usePatch({ meta: { skipGlobalError: true } })
    const form = useForm<{ amount: number | ""; comment: string; date: string }>({ resolver: salaryRequestResolver(t), defaultValues: { amount: "", comment: "", date: "" } })
    useEffect(() => {
        if (!modal.isOpen) return
        form.reset(editRow
            ? { amount: Number(editRow.amount), comment: editRow.comment ?? "", date: dayOf(editRow.created) }
            : { amount: "", comment: "", date: "" })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- forma modal ochilganda/qator id o'zgarganda to'ldiriladi; editRow obyekti qo'shilsa so'rov yangilanishida kiritilgan matn o'chadi
    }, [modal.isOpen, editRow?.id])
    const done = (msg: string) => {
        toast.success(msg)
        refresh()
        modal.closeModal()
        onDone?.()
    }
    return (
        <Modal modalKey={SALARY_REQUEST_MODAL} title={t("trips.row.extra_salary")} size="max-w-md">
            <form
                className="flex flex-col gap-3"
                onSubmit={form.handleSubmit((v) => {
                    const body = { amount: moneyPayload(v.amount), comment: v.comment || null, ...(v.date ? { date: v.date } : {}) }
                    if (editRow) {
                        patch(`checkout/kassa-v2/trips/${tripId}/extra-salary/${editRow.id}`, body, {
                            onSuccess: () => done(t("messages.success_edit")),
                            onError: (e: unknown) => toast.error(errorText(e)),
                        })
                        return
                    }
                    mutate(`checkout/kassa-v2/trips/${tripId}/extra-salary`, body, {
                        onSuccess: () => done(t("trips.row.extra_salary_saved")),
                        onError: (e: unknown) => toast.error(errorText(e)),
                    })
                })}
            >
                <FormNumberInput
                    decimalScale={2}
                    required
                    control={form.control}
                    name="amount"
                    label={t("form.amount")}
                    thousandSeparator=" "
                    allowNegative={false}
                    registerOptions={{ validate: (v: unknown) => Number(v) > 0 || t("kassa.amount_gt_zero") }}
                />
                <FormDatePicker
                    label={t("form.date")}
                    control={form.control}
                    name="date"
                    placeholder={t("trips.kirim.date_today")}
                    calendarProps={{ disabled: { after: new Date() } }}
                />
                <FormTextarea label={t("form.comment")} name="comment" methods={form} />
                <p className="text-xs text-muted-foreground">{t("trips.row.extra_salary_hint")}</p>
                <div className="flex justify-end">
                    <Button type="submit" className="min-w-32" loading={isPending || isPatching}>{t("actions.save")}</Button>
                </div>
            </form>
        </Modal>
    )
}


export const ADVANCE_RETURN_MODAL = "advance-return"

type ReturnRequest = { id: number; status: number; amount: string; comment: string | null; rejected_comment: string | null; created: string; target_cash_flow?: number | null | undefined }

export function AdvanceReturns({ tripId, advanceId }: { tripId?: number | undefined; advanceId: number }) {
    const { t } = useTranslation()
    const { data } = useGet<{ results: ReturnRequest[] }>(REQUESTS, {
        params: { trip: tripId, kind: "avans_qaytarish", status: "10,-10,20" },
        enabled: !!tripId,
    })
    const rows = (data?.results ?? []).filter((r) => r.target_cash_flow === advanceId)
    if (!rows.length) return null
    return (
        <div className="flex flex-col gap-1.5 mb-3">
            {rows.map((r) => {
                const label = r.status === 20 ? t("trips.row.returned") : r.status === -10 ? t("trips.row.rejected") : t("trips.row.awaiting_cashier")
                const variant = r.status === 20 ? "default" : r.status === -10 ? "destructive" : "orange"
                return (
                    <div key={r.id} className="flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm">
                        <span className="font-medium tabular-nums text-green-600">+ {formatMoney(Number(r.amount))}</span>
                        <span>{t("trips.row.remainder_returned")}</span>
                        <Badge variant={variant} className="w-fit whitespace-nowrap">{label}</Badge>
                        {r.status === -10 && r.rejected_comment && <span className="text-xs text-muted-foreground">{t("trips.row.reason_label", { reason: r.rejected_comment })}</span>}
                        <span className="ml-auto text-xs text-muted-foreground whitespace-nowrap">{formatDateTime(r.created)}</span>
                    </div>
                )
            })}
        </div>
    )
}

export function AdvanceReturnModal({ advanceId, left }: { advanceId: number | null; left: number }) {
    const { t } = useTranslation()
    const modal = useModal(ADVANCE_RETURN_MODAL)
    const refresh = useRefreshFinance()
    const { mutate, isPending } = usePost({ meta: { skipGlobalError: true } })
    const form = useForm<{ amount: number | ""; comment: string }>({ resolver: advanceReturnResolver(t), defaultValues: { amount: "", comment: "" } })
    useEffect(() => {
        if (modal.isOpen) form.reset({ amount: left > 0 ? left : "", comment: "" })
    }, [modal.isOpen, left, form])
    return (
        <Modal modalKey={ADVANCE_RETURN_MODAL} title={t("trips.row.return_remainder_title")} size="max-w-md">
            <form
                className="flex flex-col gap-3"
                onSubmit={form.handleSubmit((v) => {
                    if (!advanceId) return
                    mutate(REQUESTS, { kind: "avans_qaytarish", cash_flow: advanceId, amount: moneyPayload(v.amount), comment: v.comment || null }, {
                        onSuccess: () => {
                            toast.success(t("trips.row.return_sent"))
                            refresh()
                            modal.closeModal()
                        },
                        onError: (e: unknown) => toast.error(errorText(e)),
                    })
                })}
            >
                <p className="text-sm text-muted-foreground">
                    <Trans i18nKey="trips.row.left_from_advance" values={{ amount: formatMoneyText(left) }} components={{ b: <b /> }} />
                </p>
                <div className="flex justify-end -mb-2">
                    <Button type="button" size="sm" variant="secondary" disabled={left <= 0} onClick={() => form.setValue("amount", left, { shouldValidate: true })}>
                        {t("trips.row.set_remainder", { amount: formatMoneyText(Math.max(left, 0)) })}
                    </Button>
                </div>
                <FormNumberInput
                    decimalScale={2}
                    required
                    control={form.control}
                    name="amount"
                    label={t("trips.row.return_amount")}
                    thousandSeparator=" "
                    allowNegative={false}
                    registerOptions={{ validate: (v: unknown) => Number(v) > 0 || t("kassa.amount_gt_zero") }}
                />
                <FormTextarea label={t("form.comment")} name="comment" methods={form} />
                <div className="flex justify-end">
                    <Button type="submit" className="min-w-32" loading={isPending}>{t("trips.row.send_to_cashier")}</Button>
                </div>
            </form>
        </Modal>
    )
}
