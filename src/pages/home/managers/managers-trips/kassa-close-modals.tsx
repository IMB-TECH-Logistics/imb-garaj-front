import { moneyPayload } from "@/lib/money-payload"
import type { usePatch } from "@/hooks/usePatch"
import Modal from "@/components/custom/modal"
import { FormNumberInput } from "@/components/form/number-input"
import FormTextarea from "@/components/form/textarea"
import { Button } from "@/components/ui/button"
import { MANAGERS_EXPENSES } from "@/constants/api-endpoints"
import { useModal } from "@/hooks/useModal"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"

import type { Dispatch, SetStateAction } from "react"
import type { UseFormReturn } from "react-hook-form"
import type { Expense, SalaryOrder } from "./kassa-close-types"
import { EDIT_MODAL, SALARY_MODAL, errorText, money, salaryNeedsReason } from "./kassa-close-types"

export const ExpenseEditModal = ({ form, selected, patch, saving, refresh, edit, catList }: {
    form: UseFormReturn<{ amount: number | ""; category: string; comment: string }>
    selected: Expense | null
    patch: ReturnType<typeof usePatch>["mutate"]
    saving: boolean
    refresh: () => void
    edit: ReturnType<typeof useModal>
    catList: { id: number; name: string }[]
}) => {
    const { t } = useTranslation()
    return (
            <Modal modalKey={EDIT_MODAL} title={t("trips.kclose.edit_expense")} size="max-w-md">
                <form
                    className="flex flex-col gap-3"
                    onSubmit={form.handleSubmit((v) => {
                        if (!selected) return
                        patch(`${MANAGERS_EXPENSES}/${selected.id}`, { amount: moneyPayload(v.amount), category: v.category ? Number(v.category) : null, comment: v.comment || null }, {
                            onSuccess: () => { toast.success(t("trips.kclose.expense_changed")); refresh(); edit.closeModal() },
                            onError: (e: unknown) => toast.error(errorText(e)),
                        })
                    })}
                >
                    <FormNumberInput decimalScale={2} required control={form.control} name="amount" label={t("form.amount_total")} thousandSeparator=" " allowNegative={false} registerOptions={{ validate: (v: unknown) => Number(v) > 0 || t("kassa.amount_gt_zero") }} />
                    <label className="flex flex-col gap-1.5 text-sm font-medium">
                        {t("form.applies_to")}
                        <select {...form.register("category")} className="h-10 rounded-md border bg-background px-3 text-sm font-normal">
                            {catList.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                    </label>
                    <FormTextarea label={t("form.comment")} name="comment" methods={form} />
                    <div className="flex justify-end">
                        <Button type="submit" className="min-w-32" loading={saving}>{t("actions.save")}</Button>
                    </div>
                </form>
            </Modal>
    )
}

export const SalaryEditModal = ({ salaryForm, salaryRow, setSalaries, setReasons, salaryModal }: {
    salaryForm: UseFormReturn<{ amount: number | ""; reason: string }>
    salaryRow: SalaryOrder | null
    setSalaries: Dispatch<SetStateAction<Record<number, number>>>
    setReasons: Dispatch<SetStateAction<Record<number, string>>>
    salaryModal: ReturnType<typeof useModal>
}) => {
    const { t } = useTranslation()
    // G-28: summa tarifdan farq qilsa sabab majburiy (be ham tekshiradi)
    const needsReason = !!salaryRow && salaryNeedsReason(salaryRow, Number(salaryForm.watch("amount")) || 0)
    return (
            <Modal modalKey={SALARY_MODAL} title={t("trips.kclose.edit_salary")} size="max-w-md">
                <form
                    className="flex flex-col gap-3"
                    onSubmit={salaryForm.handleSubmit((v) => {
                        if (!salaryRow) return
                        const reason = needsReason ? v.reason.trim() : ""
                        setSalaries((s) => ({ ...s, [salaryRow.order]: Number(v.amount) || 0 }))
                        setReasons((r) => ({ ...r, [salaryRow.order]: reason }))
                        salaryModal.closeModal()
                    })}
                >
                    <p className="text-sm text-muted-foreground">
                        {t("trips.kclose.salary_hint", {
                            route: salaryRow?.route,
                            tariff: salaryRow?.tariff != null ? `${money(Number(salaryRow.tariff))} ${t("trips.units.som")}` : t("trips.kclose.not_set"),
                        })}
                    </p>
                    <FormNumberInput decimalScale={2} control={salaryForm.control} name="amount" label={t("trips.kclose.salary")} thousandSeparator=" " allowNegative={false} />
                    {needsReason && (
                        <FormTextarea
                            required
                            maxLength={500}
                            label={t("trips.kclose.salary_reason")}
                            placeholder={t("trips.kclose.salary_reason_placeholder")}
                            name="reason"
                            methods={salaryForm}
                            registerOptions={{ validate: (v: unknown) => !!String(v ?? "").trim() || t("trips.kclose.salary_reason_required") }}
                        />
                    )}
                    <div className="flex justify-end">
                        <Button type="submit" className="min-w-32">{t("actions.save")}</Button>
                    </div>
                </form>
            </Modal>
    )
}
