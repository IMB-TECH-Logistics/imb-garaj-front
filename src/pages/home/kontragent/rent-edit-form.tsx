import { FormDatePicker } from "@/components/form/date-picker"
import { FormNumberInput } from "@/components/form/number-input"
import { Button } from "@/components/ui/button"
import { useDelete } from "@/hooks/useDelete"
import { useModal } from "@/hooks/useModal"
import { usePatch } from "@/hooks/usePatch"
import { usePost } from "@/hooks/usePost"
import { useQueryClient } from "@tanstack/react-query"
import { Trash2 } from "lucide-react"
import { useEffect, useMemo } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { rentEditSchema } from "@/lib/form-schemas/r10b"
import { useForm, type Resolver } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { num, onApiError } from "./api"
import { PriceFields } from "./rent-price-fields"
import {
    InfoHint,
    RENT_PRICE,
    VEHICLE_RENTS,
    VehicleRent,
    dayLabel,
    prevDay,
    refreshKontragent,
    rentHistory,
    usd,
} from "./rent-common"

type RentEditValues = {
        price_usd: number | ""
        price_rate: number | ""
        monthly_usd: number | ""
        vat_percent: number | ""
        since: string
    }

export const RentEditForm = ({
    rent,
    onDone,
}: {
    rent: VehicleRent | null
    onDone: () => void
}) => {
    const { t } = useTranslation()
    const qc = useQueryClient()
    const { closeModal } = useModal(RENT_PRICE)
    const history = useMemo(() => (rent ? rentHistory(rent) : []), [rent])
    const current = history[history.length - 1]
    const form = useForm<RentEditValues>({
        resolver: zodResolver(useMemo(() => rentEditSchema(t), [t])) as unknown as Resolver<RentEditValues>,
        defaultValues: {
            price_usd: "",
            price_rate: "",
            monthly_usd: "",
            vat_percent: 12,
            since: "",
        },
    })
    useEffect(() => {
        if (!rent || !current) return
        form.reset({
            price_usd: num(rent.price_usd) ? num(rent.price_usd) : "",
            price_rate: rent.price_rate ? num(rent.price_rate) : "",
            monthly_usd: num(current.monthly_usd),
            vat_percent: num(current.vat_percent),
            since: current.since ?? "",
        })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- forma faqat ijara id/davrlar soni o'zgarganda to'ldiriladi; rent/current obyekti qo'shilsa so'rov yangilanishida foydalanuvchi tahriri o'chadi
    }, [rent?.id, rent?.periods?.length])
    const done = () => {
        toast.success(t("messages.success_edit"))
        refreshKontragent(qc)
    }
    const { mutateAsync: patchAsync, isPending: patching } = usePatch({
        onError: onApiError(t("messages.error")),
    })
    const { mutateAsync: postAsync, isPending: posting } = usePost({
        onError: onApiError(t("messages.error")),
    })
    const { mutate: removePeriod } = useDelete({
        onSuccess: () => refreshKontragent(qc),
        onError: onApiError(t("messages.error")),
    })
    if (!rent || !current) return null

    const onSubmit = async (v: {
        price_usd: number | ""
        price_rate: number | ""
        monthly_usd: number | ""
        vat_percent: number | ""
        since: string
    }) => {
        try {
            const body: Record<string, unknown> = {
                price_usd: num(v.price_usd),
                price_rate: v.price_rate === "" ? null : num(v.price_rate),
            }
            const changed =
                num(v.monthly_usd) !== num(current.monthly_usd) ||
                num(v.vat_percent) !== num(current.vat_percent)
            const sameMonth =
                (v.since || "") ===
                (current.since ?? "")
            if (changed && (sameMonth || !v.since)) {
                // Shu davrning o'zidagi xatoni tuzatish
                if (current.periodId) {
                    await postAsync(`${VEHICLE_RENTS}/${rent.id}/periods`, {
                        since: current.since,
                        monthly_usd: num(v.monthly_usd),
                        vat_percent: num(v.vat_percent),
                    })
                } else {
                    body.monthly_usd = num(v.monthly_usd)
                    body.vat_percent = num(v.vat_percent)
                }
            } else if (!sameMonth && v.since) {
                if (!current.periodId && !rent.since && !changed) {
                    body.since = v.since
                } else {
                    // Yangi oydan boshqa summa — eski oylar eski summada qoladi
                    await postAsync(`${VEHICLE_RENTS}/${rent.id}/periods`, {
                        since: v.since,
                        monthly_usd: num(v.monthly_usd),
                        vat_percent: num(v.vat_percent),
                    })
                }
            }
            await patchAsync(`${VEHICLE_RENTS}/${rent.id}`, body)
            done()
            closeModal()
            onDone()
        } catch {
            // xato toast'i onError'da ko'rsatiladi
        }
    }

    return (
        <form
            className="flex flex-col gap-3"
            onSubmit={form.handleSubmit(onSubmit)}
        >
            <div className="flex items-center gap-1.5 text-sm font-medium">
                {t("fin_report.rent_card.price_title")}
                <InfoHint text={t("fin_report.rent_card.price_hint")} />
            </div>
            <PriceFields control={form.control} />

            <div className="flex items-center gap-1.5 text-sm font-medium pt-1">
                {t("fin_report.rent_card.rent_title")}
                <InfoHint text={t("fin_report.rent_card.periods_hint")} />
            </div>
            <div className="flex flex-col gap-3">
                <FormNumberInput
                    required
                    control={form.control}
                    name="monthly_usd"
                    label={t("fin_report.rent_card.monthly_usd")}
                    thousandSeparator=" "
                    decimalScale={0}
                    allowNegative={false}
                    registerOptions={{
                        validate: (v: unknown) =>
                            Number(v) > 0 || t("investors.errors.gt_zero"),
                    }}
                />
                <FormNumberInput
                    control={form.control}
                    name="vat_percent"
                    label={t("fin_report.rent_card.vat_percent")}
                    decimalScale={2}
                    allowNegative={false}
                />
            </div>
            <FormDatePicker
                control={form.control}
                name="since"
                label={t("fin_report.rent_card.since")}
            />

            <div className="flex flex-col gap-1 pt-1">
                <div className="text-sm font-medium">
                    {t("fin_report.rent_card.history_title")}
                </div>
                <div className="flex flex-col divide-y rounded-md border text-sm">
                    {history.map((h, i) => {
                        const next = history[i + 1]
                        const from =
                            h.since ?
                                dayLabel(h.since)
                            :   t("fin_report.rent_card.from_start")
                        const to =
                            next?.since ?
                                dayLabel(prevDay(next.since))
                            :   t("fin_report.rent_card.until_now")
                        return (
                            <div
                                key={h.key}
                                className="flex items-center justify-between gap-2 px-2 py-1.5"
                            >
                                <span
                                    className={
                                        next ? "text-muted-foreground" : ""
                                    }
                                >
                                    {from} – {to}
                                </span>
                                <span className="flex items-center gap-1.5 tabular-nums">
                                    {usd(h.monthly_usd)}
                                    {num(h.vat_percent) ?
                                        <span className="text-muted-foreground">
                                            {" "}
                                            + {num(h.vat_percent)}%
                                        </span>
                                    :   null}
                                    {h.periodId ?
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="h-6 w-6 text-destructive"
                                            aria-label={t("actions.delete")}
                                            onClick={() =>
                                                removePeriod(
                                                    `${VEHICLE_RENTS}/${rent.id}/periods/${h.periodId}`,
                                                )
                                            }
                                        >
                                            <Trash2 className="w-3 h-3" />
                                        </Button>
                                    :   <span className="w-6" />}
                                </span>
                            </div>
                        )
                    })}
                </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
                <Button
                    type="button"
                    variant="outline"
                    className="min-w-28"
                    onClick={closeModal}
                >
                    {t("actions.cancel")}
                </Button>
                <Button
                    type="submit"
                    className="min-w-32"
                    loading={patching || posting}
                >
                    {t("actions.save")}
                </Button>
            </div>
        </form>
    )
}
