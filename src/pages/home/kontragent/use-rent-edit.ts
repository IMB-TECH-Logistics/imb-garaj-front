import { useQueryClient } from "@tanstack/react-query"
import { useEffect, useMemo } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { rentEditSchema } from "@/lib/form-schemas/r10b"
import { useForm, type Resolver } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { useDelete } from "@/hooks/useDelete"
import { useModal } from "@/hooks/useModal"
import { usePatch } from "@/hooks/usePatch"
import { usePost } from "@/hooks/usePost"
import { num, onApiError } from "./api"
import { RENT_PRICE, VEHICLE_RENTS, VehicleRent, refreshKontragent, rentHistory } from "./rent-common"

export type RentEditValues = {
    price_usd: number | ""
    price_rate: number | ""
    monthly_usd: number | ""
    vat_percent: number | ""
    since: string
}

export const useRentEdit = (rent: VehicleRent | null, onDone: () => void) => {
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

    const onSubmit = async (v: RentEditValues) => {
        if (!rent || !current) return
        try {
            const body: Record<string, unknown> = {
                price_usd: num(v.price_usd),
                price_rate: v.price_rate === "" ? null : num(v.price_rate),
            }
            const changed =
                num(v.monthly_usd) !== num(current.monthly_usd) ||
                num(v.vat_percent) !== num(current.vat_percent)
            const sameMonth = (v.since || "") === (current.since ?? "")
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

    return { t, form, history, current, closeModal, removePeriod, saving: patching || posting, onSubmit }
}
