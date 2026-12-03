import { moneyPayload } from "@/lib/money-payload"
import { kassaV2LegacyIncomeResolver, kassaV2VstIncomeResolver } from "@/lib/form-schemas/h3"
import { tashkentInputToIso } from "@/lib/today-iso"
import { FormCombobox } from "@/components/form/combobox"
import { FormDateTimePicker } from "@/components/form/form-datetime-picker"
import { FormMultiCombobox } from "@/components/form/multi-combobox"
import { FormNumberInput } from "@/components/form/number-input"
import FormTextarea from "@/components/form/textarea"
import { SETTINGS_EXPENSES, SETTINGS_SELECTABLE_USERS } from "@/constants/api-endpoints"
import Modal from "@/components/custom/modal"
import { AddCategoryForm } from "@/pages/home/managers/managers-trips/kirim-xarajat/add-category-form"
import { useVstFinance } from "@/hooks/use-vst-finance"
import { useKontragents, useRefreshFinance } from "@/pages/home/kontragent/api"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { useEffect, useMemo } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { fmtDate, KassaTx, KV2_INCOME, KV2_EXPENSE, n, useKassaPatch, useKassaPost } from "./api"
import { M } from "./modal-keys"
import { useAmountRules, toLocalInput, onErr } from "./modal-utils"
import { Save } from "./modal-save"

export const OFFICE_CATEGORY_MODAL = "kassa-office-category"

export const inputCls = "h-9 rounded-md border bg-background px-2 text-sm w-full"

export const LegacyIncomeModal = ({ editing, out = false }: { editing: KassaTx | null; out?: boolean | undefined }) => {
    const { t } = useTranslation()
    const amountRules = useAmountRules()
    const { closeModal, isOpen } = useModal(M.income)
    const { openModal: openAddCategory } = useModal(OFFICE_CATEGORY_MODAL)
    type Kind = "office" | "vehicle" | ""
    type F = { amount: number | ""; source: string; comment: string; date: string; vehicles: number[]; category: number | null; kind: Kind }
    const blank: F = { amount: "", source: "", comment: "", date: toLocalInput(new Date().toISOString()), vehicles: [], category: null, kind: "vehicle" }
    const form = useForm<F>({ defaultValues: blank, resolver: kassaV2LegacyIncomeResolver(t, { out, editing: !!editing }) })
    const kind = form.watch("kind")
    const kindOptions = [
        { id: "office", name: t("fin.kv2.expense_kind_office") },
        { id: "vehicle", name: t("fin.kv2.expense_kind_vehicle") },
    ]
    const { data: vehicleOptions } = useGet<{ id: number; name: string }[]>("selectable/vehicle", { params: { model_name: "vehicle" }, enabled: isOpen && out })
    const { data: categoryData } = useGet<{ results?: { id: number; name: string }[] | undefined } | { id: number; name: string }[]>(SETTINGS_EXPENSES, { params: { type: 4, page_size: 10000, ordering: "name" }, enabled: isOpen && out })
    const categoryOptions = Array.isArray(categoryData) ? categoryData : categoryData?.results ?? []
    const post = useKassaPost(closeModal)
    const patch = useKassaPatch(closeModal)
    const { data: users } = useGet<{ id: number; first_name?: string | undefined; last_name?: string | undefined; username?: string | undefined }[]>(SETTINGS_SELECTABLE_USERS, { params: { staff: 1 }, enabled: isOpen })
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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- blank har renderda yangi obyekt: qo'shilsa form.reset har renderda yuradi va kiritilgan qiymat o'chadi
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
                const body = { amount: moneyPayload(v.amount), source: v.source || null, comment: v.comment || null, date: tashkentInputToIso(v.date), ...(out ? target : {}) }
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
            <FormNumberInput decimalScale={2} required control={form.control} name="amount" label={t("form.amount")} placeholder={`${t("form.example")}: 1 000 000`} thousandSeparator=" " allowNegative={false} registerOptions={amountRules} />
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

export const VstIncomeModal = ({ editing }: { editing: KassaTx | null }) => {
    const { t } = useTranslation()
    const amountRules = useAmountRules()
    const { closeModal, isOpen } = useModal(M.income)
    type IncomeType = "vst" | "investor" | "other"
    type F = { amount: number | ""; income_type: IncomeType | ""; source: string; comment: string; date: string }
    const OTHER = "__other__"
    const empty: F = { amount: "", income_type: "", source: "", comment: "", date: toLocalInput(new Date().toISOString()) }
    const form = useForm<F>({ defaultValues: empty, resolver: kassaV2VstIncomeResolver(t, OTHER) })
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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- empty har renderda yangi obyekt: qo'shilsa form.reset har renderda yuradi va kiritilgan qiymat o'chadi
    }, [isOpen, editing])
    useEffect(() => {
        if (incomeType !== "investor" && form.getValues("source")) form.setValue("source", "")
    }, [incomeType, form])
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
                    amount: moneyPayload(v.amount),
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
            <FormNumberInput decimalScale={2} required control={form.control} name="amount" label={t("form.amount")} placeholder={`${t("form.example")}: 1 000 000`} thousandSeparator=" " allowNegative={false} registerOptions={amountRules} />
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

export const IncomeModal = ({ editing, out = false }: { editing: KassaTx | null; out?: boolean | undefined }) => {
    const vst = useVstFinance()
    if (vst && !out) return <VstIncomeModal editing={editing} />
    return <LegacyIncomeModal editing={editing} out={out} />
}
