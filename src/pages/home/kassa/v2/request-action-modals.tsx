import FormTextarea from "@/components/form/textarea"
import { reasonResolver } from "@/lib/form-schemas/h2"
import { Button } from "@/components/ui/button"
import { useModal } from "@/hooks/useModal"
import { useEffect } from "react"
import { useForm } from "react-hook-form"
import PayDateField, { usePayDate } from "@/pages/home/managers/managers-trips/pay-date-field"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { fmtDate, KassaRequest, KassaTx, KIND_DIR, KV2, KV2_INCOME, KV2_REQUESTS, money, useKassaDelete, useKassaPost, useRefreshKassa } from "./api"
import { CloseLines } from "./tables"
import { M } from "./modal-keys"
import { advanceFrom } from "./kassa-rows"
import { isAmountChanged, onErr, payBody } from "./modal-utils"

export const DeleteIncomeModal = ({ row }: { row: KassaTx | null }) => {
    const { t } = useTranslation()
    const { closeModal } = useModal(M.deleteIncome)
    const del = useKassaDelete(closeModal)
    if (!row) return null
    return (
        <div className="flex flex-col gap-4">
            <p className="text-sm">
                <b>{money(row.amount)} {t("page.som")}</b> {t("fin.kv2.delete_income_text", { date: fmtDate(row.created) })}
            </p>
            <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={closeModal}>{t("actions.cancel")}</Button>
                <Button
                    variant="destructive"
                    loading={del.isPending}
                    onClick={() => del.mutate(`${KV2_INCOME}/${row.id}`, { onSuccess: () => toast.success(t("fin.kv2.income_deleted")), onError: onErr })}
                >
                    {t("actions.delete")}
                </Button>
            </div>
        </div>
    )
}

export const ReverseModal = ({ row }: { row: KassaTx | null }) => {
    const { t } = useTranslation()
    const { closeModal, isOpen } = useModal(M.reverse)
    const post = useKassaPost(closeModal)
    const form = useForm<{ comment: string }>({ resolver: reasonResolver(t, "comment", t("fin.kv2.reason")), defaultValues: { comment: "" } })
    useEffect(() => { if (!isOpen) form.reset({ comment: "" }) }, [isOpen, form])
    if (!row) return null
    return (
        <form
            className="flex flex-col gap-3"
            onSubmit={form.handleSubmit((v) => {
                if (!v.comment.trim()) return form.setError("comment", { message: t("fin.kv2.enter_reason") })
                post.mutate(`${KV2}/transactions/${row.id}/reverse`, { reason: v.comment.trim() }, {
                    onSuccess: () => toast.success(t("fin.kv2.reversed_ok")),
                    onError: onErr,
                })
            })}
        >
            <p className="text-sm">
                <b>{row.dir === "in" ? "+" : "-"}{money(row.amount)} {t("page.som")}</b> · {row.kind_label} · {row.party || "—"}
            </p>
            <p className="text-sm text-muted-foreground">
                {t(`fin.kv2.reverse_note_${row.dir}${row.driver ? "_driver" : ""}`)}
            </p>
            <FormTextarea required label={t("fin.kv2.reason")} name="comment" methods={form} />
            <div className="flex justify-end">
                <Button variant="destructive" className="min-w-32" type="submit" loading={post.isPending}>{t("fin.kv2.reverse_btn")}</Button>
            </div>
        </form>
    )
}

export const PayModal = ({ request }: { request: KassaRequest | null }) => {
    const { t } = useTranslation()
    const { closeModal } = useModal(M.pay)
    const post = useKassaPost(closeModal)
    const refresh = useRefreshKassa()
    const [payDate, setPayDate] = usePayDate(request?.trip_end, request?.id)
    if (!request) return null
    const out = KIND_DIR[request.kind] === "out"
    return (
        <div className="flex flex-col gap-4">
            <p className="text-sm">
                <b>{request.amount === null ? "—" : `${money(request.amount)} ${t("page.som")}`}</b> · {request.close ? t("fin.kv2.close_turnover_n", { id: request.trip }) : request.kind_label} · {request.driver_name || "—"}
                {advanceFrom(request, t("fin.kv2.from_kassa")) && <> · {t("fin.kv2.from_who", { name: advanceFrom(request, t("fin.kv2.from_kassa")) })}</>}
            </p>
            {request.close && (
                <div className="rounded-lg border px-3 py-2">
                    <CloseLines c={request.close} />
                </div>
            )}
            <p className="text-sm text-muted-foreground">
                {request.close
                    ? out ? t("fin.kv2.pay_close_out", { amount: `${money(request.amount)} ${t("page.som")}` }) : t("fin.kv2.pay_close_in", { amount: `${money(request.amount)} ${t("page.som")}` })
                    : out ? t("fin.kv2.pay_out_text") : t("fin.kv2.pay_in_text")}
            </p>
            {!!request.edits?.length && (
                <div className="rounded-lg border border-orange-500/40 bg-orange-500/5 px-3 py-2 text-xs flex flex-col gap-0.5">
                    {request.edits.map((e, i) => (
                        <span key={i}>{t("fin.kv2.amount_edited_by", { name: e.by_name || "—", old: money(e.old_amount), new: money(e.new_amount) })}</span>
                    ))}
                </div>
            )}
            <PayDateField value={payDate} onChange={setPayDate} />
            <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={closeModal}>{t("actions.cancel")}</Button>
                <Button
                    className="min-w-32"
                    loading={post.isPending}
                    onClick={() => post.mutate(`${KV2_REQUESTS}/${request.id}/pay`, payBody(request, payDate), {
                        onSuccess: () => toast.success(out ? t("fin.kv2.paid_out_done") : t("fin.kv2.cash_in_done")),
                        onError: (e: unknown) => {
                            onErr(e)
                            if (isAmountChanged(e)) { refresh(); closeModal() }
                        },
                    })}
                >
                    {out ? t("vst.gave") : t("fin.kv2.received")}
                </Button>
            </div>
        </div>
    )
}

export const RejectModal = ({ request }: { request: KassaRequest | null }) => {
    const { t } = useTranslation()
    const { closeModal, isOpen } = useModal(M.reject)
    const post = useKassaPost(closeModal)
    const form = useForm<{ comment: string }>({ resolver: reasonResolver(t, "comment", t("fin.kv2.reason")), defaultValues: { comment: "" } })
    useEffect(() => { if (!isOpen) form.reset({ comment: "" }) }, [isOpen, form])
    return (
        <form
            className="flex flex-col gap-3"
            onSubmit={form.handleSubmit((v) => {
                if (!v.comment.trim()) return form.setError("comment", { message: t("fin.kv2.enter_reason") })
                if (request)
                    post.mutate(`${KV2_REQUESTS}/${request.id}/reject`, { rejected_comment: v.comment.trim() }, {
                        onSuccess: () => toast.success(t("fin.kv2.request_rejected_back")),
                        onError: onErr,
                    })
            })}
        >
            <p className="text-sm text-muted-foreground">{t("fin.kv2.reject_note")}</p>
            <FormTextarea required label={t("fin.kv2.reason")} name="comment" methods={form} />
            <div className="flex justify-end">
                <Button variant="destructive" className="min-w-32" type="submit" loading={post.isPending}>{t("kassa.reject")}</Button>
            </div>
        </form>
    )
}
