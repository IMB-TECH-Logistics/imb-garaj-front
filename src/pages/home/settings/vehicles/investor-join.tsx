import { FormCombobox } from "@/components/form/combobox"
import { FormNumberInput } from "@/components/form/number-input"
import { useHasAction } from "@/constants/useUser"
import { usePost } from "@/hooks/usePost"
import { onApiError, useKontragents } from "@/pages/home/kontragent/api"
import { useQueryClient } from "@tanstack/react-query"
import { addMonths, format } from "date-fns"
import { useMonthLabel } from "@/pages/home/investor-hisob/view"
import type { FieldValues, UseFormReturn } from "react-hook-form"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"

export const INVESTOR_JOIN = "kontragent/investor-assets/join"

export type InvestorJoinValues = { inv_month?: string; inv_value?: string | number; inv_leasing?: string | number; inv_kontragent?: number | null }

export const investorJoinDefaults = (): InvestorJoinValues => ({ inv_month: format(new Date(), "yyyy-MM"), inv_value: "", inv_leasing: "", inv_kontragent: null })

export const useInvestorJoin = () => {
    const { t } = useTranslation()
    const qc = useQueryClient()
    const allowed = useHasAction("investor_control")
    const { data: investors = [] } = useKontragents("investor", allowed)
    const { mutate } = usePost({
        onSuccess: (res: { months?: string[] }) => {
            if (res?.months?.length) toast.success(t("investor_shares.joined", { defaultValue: "Investor ro'yxatiga qo'shildi: {{months}}", months: res.months.join(", ") }))
            qc.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith("kontragent/investor-") })
        },
        onError: onApiError(t("messages.error")),
    })
    const join = (kind: "truck" | "trailer", plate: string, model: string | undefined, year: unknown, v: InvestorJoinValues) => {
        if (!allowed || !v.inv_kontragent || v.inv_value === "" || v.inv_value == null || !v.inv_month || !plate) return
        mutate(INVESTOR_JOIN, {
            month: v.inv_month,
            kind,
            plate: plate.trim(),
            model: model ?? "",
            year: year ? Number(year) : null,
            value_usd: String(v.inv_value).replace(",", "."),
            leasing: v.inv_leasing === "" || v.inv_leasing == null ? "0" : String(v.inv_leasing).replace(",", "."),
            kontragent: v.inv_kontragent,
        })
    }
    return { enabled: allowed && investors.length > 0, investors, join }
}

export const InvestorJoinFields = ({ form, investors }: { form: UseFormReturn<FieldValues>; investors: { id: number; name: string }[] }) => {
    const { t } = useTranslation()
    const label = useMonthLabel()
    const owner = form.watch("inv_kontragent")
    const months = Array.from({ length: 27 }, (_, i) => {
        const value = format(addMonths(new Date(), 2 - i), "yyyy-MM")
        return { value, label: label(value) }
    })
    return (
        <section className="md:col-span-2 rounded-lg border bg-muted/20 p-4">
            <h3 className="mb-1 text-sm font-semibold text-muted-foreground">{t("nav.investor_shares")}</h3>
            <p className="mb-3 text-xs text-muted-foreground">
                {t("investor_shares.join_hint", { defaultValue: "To'ldirilsa, shu oydan boshlab investor ro'yxatiga qo'shiladi. Bo'sh qoldirsangiz qo'shilmaydi." })}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormCombobox name="inv_kontragent" label={t("investor_shares.owner")} options={investors} control={form.control} labelKey="name" valueKey="id" />
                <FormCombobox
                    name="inv_month"
                    label={t("investor_shares.since", { defaultValue: "Qachondan bizda (oy)" })}
                    options={months}
                    control={form.control}
                    labelKey="label"
                    valueKey="value"
                    required={!!owner}
                />
                <FormNumberInput
                    name="inv_value"
                    label={t("investor_shares.value_usd", { defaultValue: "Narxi ($)" })}
                    control={form.control}
                    decimalScale={2}
                    allowNegative={false}
                    registerOptions={{ validate: (v: unknown) => !owner || (v !== "" && v != null) || t("validation.required") }}
                />
                <FormNumberInput
                    name="inv_leasing"
                    label={t("investor_shares.leasing", { defaultValue: "Lizing (oylik, so'm)" })}
                    control={form.control}
                    decimalScale={0}
                    allowNegative={false}
                />
            </div>
        </section>
    )
}
