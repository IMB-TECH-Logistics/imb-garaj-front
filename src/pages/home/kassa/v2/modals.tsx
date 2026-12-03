import { tashkentInputToIso } from "@/lib/today-iso"
import { FormCombobox } from "@/components/form/combobox"
import { FormDateTimePicker } from "@/components/form/form-datetime-picker"
import { FormMultiCombobox } from "@/components/form/multi-combobox"
import { FormNumberInput } from "@/components/form/number-input"
import FormTextarea from "@/components/form/textarea"
import { Button } from "@/components/ui/button"
import { SETTINGS_EXPENSES, SETTINGS_SELECTABLE_USERS } from "@/constants/api-endpoints"
import Modal from "@/components/custom/modal"
import { AddCategoryForm } from "@/pages/home/managers/managers-trips/kirim-xarajat/add-category-form"
import { useVstFinance } from "@/hooks/use-vst-finance"
import { useKontragents, useRefreshFinance } from "@/pages/home/kontragent/api"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { cn } from "@/lib/utils"
import { ReactNode, useEffect, useMemo, useState } from "react"
import { useForm } from "react-hook-form"
import { keepPreviousData } from "@tanstack/react-query"
import PayDateField, { usePayDate } from "@/pages/home/managers/managers-trips/pay-date-field"
import CloseDateField from "@/pages/home/managers/managers-trips/close-date-field"
import SplitPreview from "@/pages/home/managers/managers-trips/split-preview"
import { toast } from "sonner"
import { displayAmountDraft, parseWholeAmount, sanitizeAmountDraft } from "@/lib/amount-input"
import { useTranslation } from "react-i18next"
import {
    ClosePreview,
    fmtDate,
    KassaRequest,
    KassaTrip,
    KassaTx,
    KIND_DIR,
    KV2,
    KV2_CATEGORIES,
    KV2_INCOME,
    KV2_EXPENSE,
    KV2_REQUESTS,
    KV2_TRIPS,
    money,
    n,
    Overview,
    useKassaDelete,
    useKassaPatch,
    useKassaPost,
} from "./api"
import { CloseLines } from "./tables"
import { M } from "./modal-keys"
import { advanceFrom } from "./kassa-rows"
import { useAmountRules, toLocalInput, onErr } from "./modal-utils"
import { Save } from "./modal-save"
import { subMoney, sumMoneyBy } from "@/lib/money-math"
export { M } from "./modal-keys"
export { RequestModal } from "./request-modal"

const OFFICE_CATEGORY_MODAL = "kassa-office-category"

const inputCls = "h-9 rounded-md border bg-background px-2 text-sm w-full"

const LegacyIncomeModal = ({ editing, out = false }: { editing: KassaTx | null; out?: boolean }) => {
    const { t } = useTranslation()
    const amountRules = useAmountRules()
    const { closeModal, isOpen } = useModal(M.income)
    const { openModal: openAddCategory } = useModal(OFFICE_CATEGORY_MODAL)
    type Kind = "office" | "vehicle" | ""
    type F = { amount: number | ""; source: string; comment: string; date: string; vehicles: number[]; category: number | null; kind: Kind }
    const blank: F = { amount: "", source: "", comment: "", date: toLocalInput(new Date().toISOString()), vehicles: [], category: null, kind: "vehicle" }
    const form = useForm<F>({ defaultValues: blank })
    const kind = form.watch("kind")
    const kindOptions = [
        { id: "office", name: t("fin.kv2.expense_kind_office") },
        { id: "vehicle", name: t("fin.kv2.expense_kind_vehicle") },
    ]
    const { data: vehicleOptions } = useGet<{ id: number; name: string }[]>("selectable/vehicle", { params: { model_name: "vehicle" }, enabled: isOpen && out })
    const { data: categoryData } = useGet<{ results?: { id: number; name: string }[] } | { id: number; name: string }[]>(SETTINGS_EXPENSES, { params: { type: 4, page_size: 10000, ordering: "name" }, enabled: isOpen && out })
    const categoryOptions = Array.isArray(categoryData) ? categoryData : categoryData?.results ?? []
    const post = useKassaPost(closeModal)
    const patch = useKassaPatch(closeModal)
    const { data: users } = useGet<{ id: number; first_name?: string; last_name?: string; username?: string }[]>(SETTINGS_SELECTABLE_USERS, { params: { staff: 1 }, enabled: isOpen })
    const userOptions = useMemo(() => {
        const names = (users ?? []).map((u) => [u.first_name, u.last_name].filter(Boolean).join(" ").trim() || u.username || "").filter(Boolean)
        const current = editing?.source
        return [...new Set(current ? [current, ...names] : names)].map((name) => ({ id: name, name }))
    }, [users, editing])
    useEffect(() => {
        if (!isOpen) return
        form.reset(editing
            ? {
                amount: n(editing.amount),
                source: editing.source ?? "",
                comment: editing.comment ?? "",
                date: toLocalInput(editing.created),
                vehicles: (editing.vehicles ?? []).map((v) => v.id),
                category: editing.category ?? null,
                kind: editing.category ? "office" : editing.vehicles?.length ? "vehicle" : "",
            }
            : blank)
    }, [isOpen, editing])
    return (
        <>
        <form
            className="flex flex-col gap-3"
            onSubmit={form.handleSubmit((v) => {
                if (out && !editing && !v.kind) return form.setError("kind", { message: t("fin.kv2.choose_expense_kind") })
                if (out && v.kind === "office" && !v.category) return form.setError("category", { message: t("fin.kv2.choose_office_category") })
                if (out && v.kind === "vehicle" && !v.vehicles?.length) return form.setError("vehicles", { message: t("fin.kv2.choose_expense_vehicles") })
                const target =
                    v.kind === "office" ? { vehicles: [], category: v.category }
                    : v.kind === "vehicle" ? { vehicles: v.vehicles, category: null }
                    : { vehicles: v.vehicles ?? [], category: v.category ?? null }
                const body = { amount: Number(v.amount), source: v.source || null, comment: v.comment || null, date: tashkentInputToIso(v.date), ...(out ? target : {}) }
                const url = out ? KV2_EXPENSE : KV2_INCOME
                const done = out ? t("fin.kv2.cash_out_done") : t("fin.kv2.cash_in_done")
                if (editing) patch.mutate(`${url}/${editing.id}`, body, { onSuccess: () => toast.success(t("fin.kv2.income_updated")), onError: onErr })
                else post.mutate(url, body, { onSuccess: () => toast.success(done), onError: onErr })
            })}
        >
            {out && (
                <FormCombobox required={!editing} control={form.control} name="kind" label={t("fin.kv2.expense_kind")} options={kindOptions} valueKey="id" labelKey="name" isSearch={false} isClearIcon={false} />
            )}
            {out && kind === "office" && (
                <FormCombobox required control={form.control} name="category" label={t("fin.kv2.office_category")} placeholder={t("fin.kv2.office_category_placeholder")} options={categoryOptions} valueKey="id" labelKey="name" onAdd={openAddCategory} />
            )}
            {out && kind === "vehicle" && (
                <FormMultiCombobox required control={form.control} name="vehicles" label={t("fin.kv2.expense_vehicles")} placeholder={t("fin.kv2.expense_vehicles_placeholder")} options={vehicleOptions} valueKey="id" labelKey="name" />
            )}
            <FormNumberInput required control={form.control} name="amount" label={t("form.amount")} placeholder={`${t("form.example")}: 1 000 000`} thousandSeparator=" " allowNegative={false} registerOptions={amountRules} />
            <FormDateTimePicker required control={form.control} name="date" label={t("form.date")} addButtonProps={{ className: "w-full justify-start text-left font-normal" }} />
            {!out && <FormCombobox control={form.control} name="source" label={t("fin.kv2.received_from")} options={userOptions} valueKey="id" labelKey="name" />}
            <FormTextarea label={t("form.comment")} name="comment" methods={form} />
            {editing?.edited_at && <p className="text-xs text-muted-foreground">{t("fin.kv2.last_edit", { date: fmtDate(editing.edited_at) })}</p>}
            <Save label={editing ? t("actions.save") : out ? t("fin.kv2.record_expense") : t("fin.kv2.record_income")} loading={post.isPending || patch.isPending} />
        </form>
        {out && (
            <Modal modalKey={OFFICE_CATEGORY_MODAL} title={t("fin.kv2.office_category_add")} size="max-w-sm">
                <AddCategoryForm flowType={-1} type={4} modalKey={OFFICE_CATEGORY_MODAL} queryKey={SETTINGS_EXPENSES} onCreated={(id) => form.setValue("category", id)} />
            </Modal>
        )}
        </>
    )
}

const VstIncomeModal = ({ editing }: { editing: KassaTx | null }) => {
    const { t } = useTranslation()
    const amountRules = useAmountRules()
    const { closeModal, isOpen } = useModal(M.income)
    type IncomeType = "vst" | "investor" | "other"
    type F = { amount: number | ""; income_type: IncomeType | ""; source: string; comment: string; date: string }
    const OTHER = "__other__"
    const empty: F = { amount: "", income_type: "", source: "", comment: "", date: toLocalInput(new Date().toISOString()) }
    const form = useForm<F>({ defaultValues: empty })
    const post = useKassaPost(closeModal)
    const patch = useKassaPatch(closeModal)
    const refresh = useRefreshFinance()
    const { data: kontragents = [] } = useKontragents(undefined, isOpen)
    const typeOptions = [
        { id: "vst", name: t("fin.kv2.vst_trip_payment") },
        { id: "investor", name: t("fin.kv2.income_type_investor") },
        { id: "other", name: t("fin.kv2.investor_loans") },
    ]
    const kontragentOptions = useMemo(
        () => [
            ...[...kontragents]
                .sort((a, b) => Number(b.type === "investor") - Number(a.type === "investor"))
                .map((k) => ({ id: String(k.id), name: `${k.name} · ${t(`contragent.type.${k.type}`)}` })),
            { id: OTHER, name: t("fin.kv2.source_other") },
        ],
        [kontragents, t],
    )
    const incomeType = form.watch("income_type")
    const source = form.watch("source")
    const needComment = incomeType === "other" || (incomeType === "investor" && source === OTHER)
    useEffect(() => {
        if (!isOpen) return
        form.reset(
            editing ?
                {
                    amount: n(editing.amount),
                    income_type: (editing.income_type as IncomeType) ?? "",
                    source: editing.kontragent ? String(editing.kontragent) : editing.income_type === "investor" ? OTHER : "",
                    comment: editing.comment ?? "",
                    date: toLocalInput(editing.created),
                }
            :   empty,
        )
    }, [isOpen, editing])
    useEffect(() => {
        if (incomeType !== "investor" && form.getValues("source")) form.setValue("source", "")
    }, [incomeType])
    return (
        <form
            className="flex flex-col gap-3"
            onSubmit={form.handleSubmit((v) => {
                if (!v.income_type) return form.setError("income_type", { message: t("fin.kv2.choose_income_type") })
                if (v.income_type === "investor" && !v.source) return form.setError("source", { message: t("fin.kv2.choose_investor") })
                if (needComment && !v.comment.trim()) return form.setError("comment", { message: t("fin.kv2.other_source_comment") })
                const kontragentId = v.income_type === "investor" && v.source && v.source !== OTHER ? Number(v.source) : null
                const kontragent = kontragents.find((k) => k.id === kontragentId)
                const body = {
                    amount: Number(v.amount),
                    income_type: v.income_type,
                    kontragent: kontragentId,
                    source: kontragent?.name ?? (v.income_type === "vst" ? "VST" : null),
                    comment: v.comment || null,
                    date: tashkentInputToIso(v.date),
                }
                const done = () => {
                    refresh()
                }
                if (editing)
                    patch.mutate(`${KV2_INCOME}/${editing.id}`, body, {
                        onSuccess: () => {
                            toast.success(t("fin.kv2.income_updated"))
                            done()
                        },
                        onError: onErr,
                    })
                else
                    post.mutate(KV2_INCOME, body, {
                        onSuccess: () => {
                            toast.success(t("fin.kv2.cash_in_done"))
                            done()
                        },
                        onError: onErr,
                    })
            })}
        >
            <FormCombobox required isSearch={false} control={form.control} name="income_type" label={t("fin.kv2.income_type")} options={typeOptions} valueKey="id" labelKey="name" />
            {incomeType === "investor" && (
                <FormCombobox required control={form.control} name="source" label={t("fin.kv2.received_from")} options={kontragentOptions} valueKey="id" labelKey="name" />
            )}
            <FormNumberInput required control={form.control} name="amount" label={t("form.amount")} placeholder={`${t("form.example")}: 1 000 000`} thousandSeparator=" " allowNegative={false} registerOptions={amountRules} />
            <FormDateTimePicker required control={form.control} name="date" label={t("form.date")} addButtonProps={{ className: "w-full justify-start text-left font-normal" }} />
            <FormTextarea
                required={needComment}
                label={t("form.comment")}
                name="comment"
                methods={form}
                placeholder={needComment ? t("fin.kv2.other_source_placeholder") : undefined}
            />
            {editing?.edited_at && <p className="text-xs text-muted-foreground">{t("fin.kv2.last_edit", { date: fmtDate(editing.edited_at) })}</p>}
            <Save label={editing ? t("actions.save") : t("fin.kv2.record_income")} loading={post.isPending || patch.isPending} />
        </form>
    )
}

export const IncomeModal = ({ editing, out = false }: { editing: KassaTx | null; out?: boolean }) => {
    const vst = useVstFinance()
    if (vst && !out) return <VstIncomeModal editing={editing} />
    return <LegacyIncomeModal editing={editing} out={out} />
}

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
    const form = useForm<{ comment: string }>({ defaultValues: { comment: "" } })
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
                <b>{row.dir === "in" ? "+" : "−"}{money(row.amount)} {t("page.som")}</b> · {row.kind_label} · {row.party || "—"}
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
    const [payDate, setPayDate] = usePayDate(request?.trip_end, request?.id)
    if (!request) return null
    const out = KIND_DIR[request.kind] === "out"
    return (
        <div className="flex flex-col gap-4">
            <p className="text-sm">
                <b>{money(request.amount)} {t("page.som")}</b> · {request.close ? t("fin.kv2.close_turnover_n", { id: request.trip }) : request.kind_label} · {request.driver_name || "—"}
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
            <PayDateField value={payDate} onChange={setPayDate} />
            <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={closeModal}>{t("actions.cancel")}</Button>
                <Button
                    className="min-w-32"
                    loading={post.isPending}
                    onClick={() => post.mutate(`${KV2_REQUESTS}/${request.id}/pay`, payDate ? { date: payDate } : {}, { onSuccess: () => toast.success(out ? t("fin.kv2.paid_out_done") : t("fin.kv2.cash_in_done")), onError: onErr })}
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
    const form = useForm<{ comment: string }>({ defaultValues: { comment: "" } })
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

const Row = ({ label, value, className }: { label: ReactNode; value: ReactNode; className?: string }) => (
    <div className={cn("flex items-center justify-between gap-3 py-1.5 text-sm", className)}>
        <span>{label}</span>
        <span className="tabular-nums whitespace-nowrap">{value}</span>
    </div>
)

type ExpenseEdit = { raw?: string; id: number; amount: number; category: number | null; comment: string | null; date: string }

export const CloseTripModal = ({ trip }: { trip: KassaTrip | null }) => {
    const { t } = useTranslation()
    const { closeModal, isOpen } = useModal(M.close)
    const post = useKassaPost(closeModal)
    const [closeDate, setCloseDate] = useState("")
    useEffect(() => { if (!isOpen) setCloseDate("") }, [isOpen])
    const { data: preview } = useGet<ClosePreview>(`${KV2_TRIPS}/${trip?.id}/close-preview`, {
        params: { date: closeDate },
        enabled: isOpen && !!trip,
        options: { staleTime: 0, gcTime: 0, placeholderData: keepPreviousData },
    })
    const { data: categories } = useGet<{ id: number; name: string }[]>(KV2_CATEGORIES, { enabled: isOpen })
    const [expenses, setExpenses] = useState<ExpenseEdit[]>([])

    useEffect(() => {
        if (!isOpen || !preview) return
        setExpenses(preview.expenses.map((e) => ({ id: e.id, amount: n(e.amount), category: e.category, comment: e.comment, date: e.date })))
    }, [isOpen, preview])

    const original = preview ? n(preview.spent) : 0
    const spent = sumMoneyBy(expenses, (e) => Math.abs(e.amount))
    const due = preview ? subMoney(n(preview.due), subMoney(spent, original)) : 0

    if (!trip) return null
    if (!preview) return <p className="text-sm text-muted-foreground">{t("messages.loading")}</p>
    const salary = n(preview.salary_default)
    const net = due - salary
    const returns = net >= 0
    const expBad = (e: ExpenseEdit) => { if (e.raw === undefined) return false; const r = parseWholeAmount(e.raw); return !r.ok && r.reason !== "empty" }
    const expFraction = (e: ExpenseEdit) => { const r = e.raw === undefined ? null : parseWholeAmount(e.raw); return !!r && !r.ok && r.reason === "fraction" }
    const setExp = (id: number, patch: Partial<ExpenseEdit>) => setExpenses((xs) => xs.map((x) => (x.id === id ? { ...x, ...patch } : x)))
    const catOptions = (current: number | null, name?: string | null) => {
        const list = categories ?? []
        return current && !list.some((c) => c.id === current) ? [...list, { id: current, name: name ?? `#${current}` }] : list
    }

    return (
        <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
                e.preventDefault()
                if (expenses.some(expBad)) { toast.error(t("validation.amount_whole")); return }
                post.mutate(`${KV2_TRIPS}/${trip.id}/close`, {
                    expenses: expenses.map((x) => ({ id: x.id, amount: x.amount, category: x.category, comment: x.comment })),
                    ...(closeDate ? { date: closeDate } : {}),
                }, {
                    onSuccess: (res: any) => res?.new_trip ? toast.success(t("trips.finish.closed_new_trip", { id: trip.id, new: res.new_trip })) : toast.success(res?.status === "yopildi" ? t("fin.kv2.close_toast_direct") : t("fin.kv2.close_toast_sent")),
                    onError: onErr,
                })
            }}
        >
            <p className="text-sm text-muted-foreground">{trip.driver_name} · {trip.plate ?? "—"}</p>
            <CloseDateField value={closeDate} onChange={setCloseDate} />
            {closeDate && <SplitPreview tripId={trip.id} date={closeDate} />}

            <div className="rounded-lg border">
                <div className="px-3 py-2 text-sm font-medium border-b">{t("fin.kv2.expenses_check")}</div>
                {expenses.length === 0 && <p className="px-3 py-2 text-sm text-muted-foreground">{t("fin.kv2.no_cash_expense")}</p>}
                {expenses.map((e) => {
                    const src = preview.expenses.find((x) => x.id === e.id)
                    return (
                        <div key={e.id} className="grid grid-cols-[1fr_130px] gap-2 px-3 py-2 border-b last:border-b-0">
                            <select value={e.category ?? ""} onChange={(ev) => setExp(e.id, { category: ev.target.value ? Number(ev.target.value) : null })} className={inputCls}>
                                {e.category == null && <option value="">—</option>}
                                {catOptions(e.category, src?.category_name).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                            <input
                                className={cn(inputCls, "text-right tabular-nums", expBad(e) && "border-destructive")}
                                inputMode="decimal"
                                aria-invalid={expBad(e)}
                                value={e.raw === undefined ? money(e.amount) : displayAmountDraft(e.raw, (d) => money(Number(d)))}
                                onBlur={() => { if (!expBad(e)) setExp(e.id, { raw: undefined }) }}
                                onChange={(ev) => {
                                    // minglik ajratgichlar harfma-harf yozilishi mumkin; kasr saqlashda bloklanadi
                                    const raw = sanitizeAmountDraft(ev.target.value)
                                    const r = parseWholeAmount(raw)
                                    setExp(e.id, { raw, ...(r.ok ? { amount: r.value } : !r.ok && r.reason === "empty" ? { amount: 0 } : {}) })
                                }} />
                            {expBad(e) && <span className="col-span-2 text-xs text-destructive">{t(expFraction(e) ? "validation.amount_whole" : "fin_report.tf.amount_invalid")}</span>}
                            <input className={cn(inputCls, "col-span-2 text-xs h-8")} placeholder={t("form.comment")} value={e.comment ?? ""} onChange={(ev) => setExp(e.id, { comment: ev.target.value || null })} />
                            <span className="col-span-2 text-xs text-muted-foreground -mt-1">{fmtDate(e.date)}</span>
                        </div>
                    )
                })}
            </div>

            <div className="rounded-lg border px-3 py-1 divide-y">
                <div>
                    <Row label={t("fin.kv2.given_from_cash")} value={`+${money(preview.given)}`} />
                    <Row label={t("fin.kv2.earned_from_trips")} value={`+${money(preview.earned)}`} />
                    <Row label={t("fin.kv2.expenses_cash")} value={`−${money(spent)}`} />
                </div>
                <Row label={t("fin.kv2.left_with_driver")} value={`${money(due)} ${t("page.som")}`} />
                <Row label={t("fin.kv2.salary_by_trips")} value={`−${money(salary)}`} />
                <Row
                    className={cn("font-semibold", returns ? "text-green-600" : "text-destructive")}
                    label={returns ? t("fin.kv2.takes_cap") : t("fin.kv2.gives_cap")}
                    value={`${money(Math.abs(net))} ${t("page.som")}`}
                />
            </div>
            <span className="text-xs text-muted-foreground">{t("fin.kv2.close_final_note")}</span>

            <Save label={due === 0 && salary === 0 ? t("fin.kv2.close_turnover") : t("fin.kv2.close_and_send")} loading={post.isPending} />
        </form>
    )
}

export type { Overview }
