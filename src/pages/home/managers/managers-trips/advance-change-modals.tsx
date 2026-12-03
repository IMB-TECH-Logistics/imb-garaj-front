import type { ListResponse } from "@/types/others"
import { advanceEditResolver, reasonResolver } from "@/lib/form-schemas/h2"
import Modal from "@/components/custom/modal"
import { FormCombobox } from "@/components/form/combobox"
import { FormDatePicker } from "@/components/form/date-picker"
import { FormNumberInput } from "@/components/form/number-input"
import FormTextarea from "@/components/form/textarea"
import { Button } from "@/components/ui/button"
import { MANAGERS_CASHFLOW, SETTINTS_PAYMENT_TYPE } from "@/constants/api-endpoints"
import { useVstFinance } from "@/hooks/use-vst-finance"
import { useKontragents } from "@/pages/home/kontragent/api"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { usePost } from "@/hooks/usePost"
import { formatDateTime } from "@/lib/format-date"
import { formatMoneyText } from "@/lib/format-money"
import { useEffect } from "react"
import { useForm } from "react-hook-form"
import { useTranslation, Trans } from "react-i18next"
import { toast } from "sonner"
import { REQUESTS, RowExtras, KASSA_SOURCE, AdvanceEditForm, dayOf, HistoryEntry, errorText, useRefreshFinance } from "./row-extras-utils"

export function HistoryDialog({ id, onClose }: { id: number; onClose: () => void }) {
    const { t } = useTranslation()
    const modalKey = `cashflow-history-${id}`
    const { openModal, closeModal, isOpen } = useModal(modalKey)
    const { data, isLoading } = useGet<HistoryEntry[]>(`${MANAGERS_CASHFLOW}/${id}/history`, {
        options: { staleTime: 0 },
    })
    useEffect(() => {
        openModal()
        return () => closeModal()
    }, [openModal, closeModal])
    useEffect(() => {
        if (isOpen === false) onClose()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- isOpen yopilganda onClose bir marta chaqiriladi; onClose (ota-komponent funksiyasi) qo'shilsa yopiq holatda har renderda chaqiriladi
    }, [isOpen])
    return (
        <Modal modalKey={modalKey} title={t("trips.row.history")} size="max-w-lg">
            <div className="flex flex-col gap-3 max-h-[60vh] overflow-y-auto">
                {isLoading && <p className="text-sm text-muted-foreground">{t("trips.row.loading")}</p>}
                {!isLoading && !data?.length && <p className="text-sm text-muted-foreground">{t("trips.row.no_history")}</p>}
                {data?.map((h) => (
                    <div key={h.id} className="rounded-lg border px-3 py-2">
                        <div className="flex justify-between text-xs text-muted-foreground mb-1">
                            <span>{h.user_name || "—"}</span>
                            <span>{formatDateTime(h.at)}</span>
                        </div>
                        {h.changes.map((c, i) => (
                            <div key={i} className="grid grid-cols-[110px_1fr] gap-2 text-sm py-0.5">
                                <span className="text-muted-foreground">{c.label}</span>
                                <span>
                                    <span className="line-through text-muted-foreground">{c.old ?? "—"}</span>
                                    {" → "}
                                    <span className="font-medium">{c.new ?? "—"}</span>
                                </span>
                            </div>
                        ))}
                    </div>
                ))}
            </div>
        </Modal>
    )
}

export const ADVANCE_EDIT_MODAL = "advance-change-edit"
export const ADVANCE_DELETE_MODAL = "advance-change-delete"

export function AdvanceChangeModals({ row }: { row: RowExtras | null }) {
    const { t } = useTranslation()
    const edit = useModal(ADVANCE_EDIT_MODAL)
    const del = useModal(ADVANCE_DELETE_MODAL)
    const refresh = useRefreshFinance()
    const { mutate, isPending } = usePost({ meta: { skipGlobalError: true } })
    const vst = useVstFinance()
    const form = useForm<AdvanceEditForm>({ resolver: advanceEditResolver(t, vst), defaultValues: { source: KASSA_SOURCE, amount: "", date: "", payment_type: "", comment: "" } })
    const delForm = useForm<{ comment: string }>({ resolver: reasonResolver(t, "comment", t("trips.row.reason")), defaultValues: { comment: "" } })
    const { data: kontragents } = useKontragents(undefined, vst && edit.isOpen)
    const { data: paymentTypes } = useGet<ListResponse<{ id: number; name: string }>>(SETTINTS_PAYMENT_TYPE, { params: { page_size: 1000000 }, enabled: edit.isOpen })
    const currentSource = row?.advance_source?.id ?? KASSA_SOURCE
    const sourceOptions = [
        { id: KASSA_SOURCE, name: t("trips.kirim.from_kassa") },
        ...(kontragents ?? []).map((k) => ({ id: String(k.id), name: k.name })),
    ]
    const source = form.watch("source")
    const staysKontragent = source !== KASSA_SOURCE

    useEffect(() => {
        if (edit.isOpen && row)
            form.reset({
                source: currentSource,
                amount: Number(row.amount),
                date: dayOf(row.created),
                payment_type: row.payment_type ?? "",
                comment: "",
            })
    }, [edit.isOpen, row, currentSource, form])

    useEffect(() => {
        if (staysKontragent && row) form.setValue("amount", Number(row.amount))
    }, [staysKontragent, row, form])

    const editPayload = (v: AdvanceEditForm) => {
        if (!row) return null
        const body: Record<string, unknown> = { kind: "avans_tuzatish", cash_flow: row.id, comment: v.comment || null }
        if (Number(v.amount) !== Number(row.amount)) body.amount = Number(v.amount)
        if (v.source && v.source !== currentSource) body.source = v.source
        if (v.date && v.date !== dayOf(row.created)) body.date = v.date
        if (v.payment_type && Number(v.payment_type) !== Number(row.payment_type ?? 0)) body.payment_type = Number(v.payment_type)
        return Object.keys(body).length > 3 ? body : null
    }
    useEffect(() => {
        if (del.isOpen) delForm.reset({ comment: "" })
    }, [del.isOpen, delForm])

    return (
        <>
            <Modal modalKey={ADVANCE_EDIT_MODAL} title={t("trips.row.edit_advance")} size="max-w-md">
                <form
                    className="flex flex-col gap-3"
                    onSubmit={form.handleSubmit((v) => {
                        const body = editPayload(v)
                        if (!body) {
                            toast.error(t("trips.row.nothing_changed"))
                            return
                        }
                        mutate(REQUESTS, body, {
                            onSuccess: () => {
                                toast.success(t("trips.row.edit_sent"))
                                refresh()
                                edit.closeModal()
                            },
                            onError: (e: unknown) => toast.error(errorText(e)),
                        })
                    })}
                >
                    <p className="text-sm text-muted-foreground">
                        <Trans i18nKey="trips.row.current_amount" values={{ amount: formatMoneyText(Number(row?.amount ?? 0)) }} components={{ b: <b /> }} />
                    </p>
                    {vst && (
                        <FormCombobox
                            control={form.control}
                            required
                            labelKey="name"
                            valueKey="id"
                            name="source"
                            options={sourceOptions}
                            label={t("trips.kirim.from_label")}
                        />
                    )}
                    <FormNumberInput
                        decimalScale={2}
                        required
                        control={form.control}
                        name="amount"
                        label={t("trips.row.new_amount")}
                        thousandSeparator=" "
                        allowNegative={false}
                        disabled={staysKontragent}
                        registerOptions={{ validate: (v: unknown) => Number(v) > 0 || t("kassa.amount_gt_zero") }}
                    />
                    {staysKontragent && <p className="text-xs text-muted-foreground">{t("trips.row.amount_needs_kassa")}</p>}
                    <FormDatePicker
                        required
                        label={t("form.date")}
                        control={form.control}
                        name="date"
                        calendarProps={{ disabled: { after: new Date() } }}
                    />
                    {!staysKontragent && (
                        <FormCombobox
                            control={form.control}
                            labelKey="name"
                            valueKey="id"
                            name="payment_type"
                            options={paymentTypes?.results ?? []}
                            label={t("form.payment_type")}
                        />
                    )}
                    <FormTextarea required label={t("trips.row.reason")} name="comment" methods={form} />
                    <div className="flex justify-end">
                        <Button type="submit" className="min-w-32" loading={isPending}>{t("trips.row.send_to_cashier")}</Button>
                    </div>
                </form>
            </Modal>

            <Modal modalKey={ADVANCE_DELETE_MODAL} title={t("trips.row.delete_advance")} size="max-w-md">
                <form
                    className="flex flex-col gap-3"
                    onSubmit={delForm.handleSubmit((v) => {
                        if (!row) return
                        if (!v.comment.trim()) return delForm.setError("comment", { message: t("trips.row.enter_reason") })
                        mutate(REQUESTS, { kind: "avans_bekor", cash_flow: row.id, comment: v.comment.trim() }, {
                            onSuccess: () => {
                                toast.success(t("trips.row.delete_sent"))
                                refresh()
                                del.closeModal()
                            },
                            onError: (e: unknown) => toast.error(errorText(e)),
                        })
                    })}
                >
                    <p className="text-sm">
                        <Trans i18nKey="trips.row.delete_text" values={{ amount: formatMoneyText(Number(row?.amount ?? 0)) }} components={{ b: <b /> }} />
                    </p>
                    <FormTextarea required label={t("trips.row.reason")} name="comment" methods={delForm} />
                    <div className="flex justify-end">
                        <Button type="submit" variant="destructive" className="min-w-32" loading={isPending}>{t("trips.row.send_to_cashier")}</Button>
                    </div>
                </form>
            </Modal>
        </>
    )
}
