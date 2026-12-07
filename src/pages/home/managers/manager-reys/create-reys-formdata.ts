import type { ReysFormValues } from "./create-reys-defaults"
import { parsePoint } from "./order-point"
import type { TripOrdersRow } from "@/types/trip"
import type { useReysDirections } from "./use-reys-directions"

export type BuildReysFormDataArgs = {
    data: ReysFormValues
    activity: number
    isReysSel: boolean
    isCityOnlySel: boolean
    isNaqdSel: boolean
    matchedDirection: ReturnType<typeof useReysDirections>["matchedDirection"]
    id: string | undefined
    isLogisticsOrder: boolean
    currentTripOrder: TripOrdersRow | undefined
    images: File[]
    removedImageIds: number[]
}

export const buildReysFormData = ({
    data,
    activity,
    isReysSel,
    isCityOnlySel,
    isNaqdSel,
    matchedDirection,
    id,
    isLogisticsOrder,
    currentTripOrder,
    images,
    removedImageIds,
}: BuildReysFormDataArgs) => {
        const formData = new FormData()
        formData.append("date", String(data.date))
        formData.append("trip", String(id))
        formData.append("activity", String(activity))
        formData.append("driver", data.driver ? String(data.driver) : "")
        formData.append("trailer_number", data.trailer_number ?? "")
        if (activity === 2 || activity === 3) {
            formData.append("started_at", data.started_at ?? "")
            if (data.finished_at) formData.append("finished_at", data.finished_at)
        }

        if (isReysSel) {
            const incomes = isNaqdSel
                ? (data.incomes ?? []).map((inc) => ({
                    payment_type: inc.payment_type,
                    currency: 1,
                    amount: String(inc.amount ?? "0"),
                    cash_receiver: inc.cash_receiver === "kassa" || inc.cash_receiver === "kontragent" ? inc.cash_receiver : "driver",
                    ...(inc.cash_receiver === "kontragent" ? { cash_kontragent: inc.cash_kontragent ?? null } : {}),
                }))
                : [
                    {
                        payment_type: matchedDirection!.payment_type,
                        currency: 1,
                        amount:
                            matchedDirection!.amount != null
                                ? String(matchedDirection!.amount)
                                : "0",
                    },
                ]

            const isEmpty = !data.cargo_type || data.cargo_type === 0

            formData.append("loading", String(data.loading))
            formData.append("unloading", String(data.unloading))
            if (!isLogisticsOrder) {
                const load = parsePoint(data.load_point ?? "")
                const unload = parsePoint(data.unload_point ?? "")
                if (load) {
                    formData.append("load_lat", String(load[0]))
                    formData.append("load_lng", String(load[1]))
                }
                if (unload) {
                    formData.append("unload_lat", String(unload[0]))
                    formData.append("unload_lng", String(unload[1]))
                }
            }
            // S-06-03: integratsiya buyurtmasining turi (yukli/yuksiz) qulf — yuborilmaydi.
            if (!isLogisticsOrder) formData.append("type", isEmpty ? "2" : "1")
            formData.append("cargo_type", isEmpty ? "" : String(data.cargo_type))
            if (!isNaqdSel && data.client) {
                formData.append("client", String(data.client))
            }
            if (!isNaqdSel && matchedDirection) {
                formData.append("direction", String(matchedDirection.id))
            }
            // Yo'nalish narxi yo'q bo'lsa kirim yuborilmaydi (0 so'mlik kirim taqiqlangan).
            const hasIncomeAmount = isNaqdSel || Number(matchedDirection?.amount) > 0
            if (hasIncomeAmount && (isNaqdSel || !currentTripOrder?.manual_income)) {
                formData.append("incomes", JSON.stringify(incomes))
            }
        } else if (isCityOnlySel) {
            formData.append("loading", String(data.loading))
            if (activity === 4) formData.append("salary_amount", String(data.salary_amount ?? 0))
        }

        images.forEach((file) => formData.append("images", file))
        removedImageIds.forEach((imgId) =>
            formData.append("removed_images", String(imgId)),
        )
    return formData
}
