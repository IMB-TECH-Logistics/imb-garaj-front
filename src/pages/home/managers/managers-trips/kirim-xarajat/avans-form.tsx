import { moneyPayload } from "@/lib/money-payload"
import type { ListResponse } from "@/types/others"
import { Button } from "@/components/ui/button"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { reqMsg, requiredValue, formSchema } from "@/lib/required-schema"
import { FormCombobox } from "@/components/form/combobox"
import { FormNumberInput } from "@/components/form/number-input"
import { FormDatePicker } from "@/components/form/date-picker"
import FormTextarea from "@/components/form/textarea"
import { useModal } from "@/hooks/useModal"
import { toast } from "sonner"
import { useGet } from "@/hooks/useGet"
import { usePost } from "@/hooks/usePost"
import { MANAGERS_CASHFLOW, MANAGERS_TRIPS, SETTINTS_PAYMENT_TYPE } from "@/constants/api-endpoints"
import { useQueryClient } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"
import { isWithinMoneyLimit } from "@/lib/money-limit"
import { useVstFinance } from "@/hooks/use-vst-finance"
import { useKontragents } from "@/pages/home/kontragent/api"

// ──── Avans form ────

const KASSA_SOURCE = "kassa"

type AvansFormValues = { source: string; amount: string | number; payment_type: string | number; comment: string; date: string }

export function AvansForm({ tripId }: { tripId?: number | undefined }) {
    const { t } = useTranslation()
    const { closeModal } = useModal("avans-berish")
    const vst = useVstFinance()
    const form = useForm<AvansFormValues>({
        defaultValues: { source: KASSA_SOURCE, amount: "", payment_type: "", comment: "", date: "" },
        resolver: (values, ctx, opts) => {
            const kontragentSource = vst && !!values.source && values.source !== KASSA_SOURCE
            return zodResolver(
                formSchema({
                    ...(vst ? { source: requiredValue(reqMsg.select(t, t("trips.kirim.from_label"))) } : {}),
                    amount: requiredValue(reqMsg.number(t, t("form.amount")), (v) =>
                        // backend v1 (ExpenseCashFlowSerializer) matni; v2 so'rov yo'li 0 ni jim tashlab 202 qaytaradi
                        Number(String(v ?? "").replace(/\s/g, "")) > 0 ? isWithinMoneyLimit(v) || t("validation.max_amount") : t("kassa.amount_gt_zero"),
                    ),
                    ...(!kontragentSource ? { payment_type: requiredValue(reqMsg.select(t, t("form.payment_type"))) } : {}),
                    date: requiredValue(reqMsg.date(t)),
                }),
            )(values, ctx, opts)
        },
    })
    const { handleSubmit, control, reset, watch } = form
    const { mutate, isPending } = usePost()
    const queryClient = useQueryClient()
    const { data: paymentTypes } = useGet<ListResponse<{ id: number; name: string }>>(SETTINTS_PAYMENT_TYPE, {
        params: { page_size: 1000000 },
    })
    const { data: kontragents } = useKontragents(undefined, vst)
    const sourceOptions = [
        { id: KASSA_SOURCE, name: t("trips.kirim.from_kassa") },
        ...(kontragents ?? []).map((k) => ({ id: String(k.id), name: k.name })),
    ]
    const source = watch("source")
    const fromKontragent = vst && !!source && source !== KASSA_SOURCE

    const onSubmit = (data: AvansFormValues) => {
        mutate(MANAGERS_CASHFLOW, {
            trip: tripId ?? null,
            amount: moneyPayload(data.amount),
            payment_type: fromKontragent ? null : data.payment_type || null,
            kontragent: fromKontragent ? Number(data.source) : undefined,
            comment: data.comment || null,
            date: data.date || null,
            action: 2,
            currency: 1,
        }, {
            onSuccess: (res: unknown) => {
                // Haydovchi-kassa rejimida server pul bermaydi — kassirga so'rov (PaymentRequest, 202) yaratadi
                const isRequest = res != null && typeof res === "object" && "recipient_type" in res
                toast.success(
                    isRequest ? t("trips.kirim.advance_request_sent")
                    : fromKontragent ? t("trips.kirim.advance_from_kontragent")
                    : t("toast.advance_given"),
                )
                queryClient.invalidateQueries({
                    predicate: (q) => {
                        const k = String(q.queryKey[0])
                        return k.includes("cashflow") || k.startsWith("checkout/kassa-v2") || k.startsWith(MANAGERS_TRIPS)
                    },
                })
                reset()
                closeModal()
            },
        })
    }

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-3">
            {vst && (
                <FormCombobox
                    control={control}
                    required
                    labelKey="name"
                    valueKey="id"
                    name="source"
                    options={sourceOptions}
                    label={t("trips.kirim.from_label")}
                />
            )}
            <div className="flex gap-3">
                <div className="flex-1 min-w-0">
                    <FormNumberInput
                        required
                        control={control}
                        label={t("form.amount")}
                        name="amount"
                        placeholder={t("trips.common.example_value", { value: "5 000 000" })}
                        thousandSeparator=" "
                        decimalScale={2}
                    />
                </div>
            </div>
            {!fromKontragent && (
                <FormCombobox
                    control={control}
                    required
                    labelKey="name"
                    valueKey="id"
                    name="payment_type"
                    options={paymentTypes?.results ?? []}
                    label={t("form.payment_type")}
                />
            )}
            <FormDatePicker
                required
                label={t("form.date")}
                control={control}
                name="date"
            />
            <FormTextarea label={t("form.comment")} methods={form} name="comment" />
            <Button className="w-full" type="submit" disabled={isPending}>
                {isPending ? t("messages.loading") : t("actions.save")}
            </Button>
        </form>
    )
}
