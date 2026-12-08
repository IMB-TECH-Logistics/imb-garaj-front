import { MANAGERS_TRIPS } from "@/constants/api-endpoints"
import { usePost } from "@/hooks/usePost"
import { usePatch } from "@/hooks/usePatch"
import { useModal } from "@/hooks/useModal"
import { useQueryClient } from "@tanstack/react-query"
import type { UseFormReset } from "react-hook-form"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import type { ManagerTrips } from "@/types/managers"
import type { KassaCloseState } from "./kassa-close-section"
import { errorTextOf, unconfirmedCount } from "./finished-parts"

type SubmitArgs = {
    item: ManagerTrips | undefined
    closeDate: string
    kassa: KassaCloseState | null
    isKassaV2: boolean
    canFinish: boolean
    unpaidCount: number
    reset: UseFormReset<ManagerTrips>
    setClosing: (v: boolean) => void
    setUnconfirmed: (v: number | null) => void
}

export function useFinishSubmit({ item, closeDate, kassa, isKassaV2, canFinish, unpaidCount, reset, setClosing, setUnconfirmed }: SubmitArgs) {
    const { t } = useTranslation()
    const { closeModal } = useModal(`${MANAGERS_TRIPS}-finished`)
    const queryClient = useQueryClient()

    function onSuccess() {
        queryClient.invalidateQueries({ queryKey: [MANAGERS_TRIPS] })
        toast.success(
            item?.id
                ? t("messages.success_edit")
                : t("messages.success_add"),
        )
        closeModal()
        reset()
    }

    const headers = { "Content-Type": "multipart/form-data" }

    const { mutateAsync: patchTripAsync } = usePatch({ meta: { skipGlobalError: true } }, { headers })
    const { mutateAsync: postCloseAsync } = usePost<unknown, { new_trip?: number | string | undefined; status?: string | undefined }>({ meta: { skipGlobalError: true } })

    const errorText = (e: unknown) => errorTextOf(e, t("trips.row.error"))

    const handleCloseError = (e: unknown) => {
        const n = unconfirmedCount(e)
        if (n) setUnconfirmed(n)
        else toast.error(errorText(e))
    }

    async function finishWithKassa(formData: FormData, tripId: number) {
        if (!kassa) return
        setClosing(true)
        try {
            await patchTripAsync(`${MANAGERS_TRIPS}/${tripId}`, formData)
            const res = await postCloseAsync(`checkout/kassa-v2/trips/${tripId}/close`, {
                ...(kassa.salaries ? { salaries: kassa.salaries } : {}), // G-104: yashirin oylikda server o'zi oladi
                expenses: kassa.expenses,
                settle: kassa.settle,
                ...(closeDate ? { date: closeDate } : {}),
            })
            queryClient.invalidateQueries({
                predicate: (q) => {
                    const k = String(q.queryKey[0])
                    return k.startsWith(MANAGERS_TRIPS) || k.includes("cashflow") || k.startsWith("checkout/kassa-v2")
                },
            })
            if (res?.new_trip) toast.success(t("trips.finish.closed_new_trip", { id: tripId, new: res.new_trip }))
            else toast.success(res?.status === "yopildi" ? t("trips.finish.closed") : t("trips.finish.closed_request_sent"))
            closeModal()
            reset()
        } catch (e) {
            handleCloseError(e)
            queryClient.invalidateQueries({ queryKey: [MANAGERS_TRIPS] })
        } finally {
            setClosing(false)
        }
    }

    function onSubmit(values: ManagerTrips, force = false) {
        if (!canFinish) {
            toast.error(
                t("trips.finish.unpaid_salary", { count: unpaidCount }),
            )
            return
        }
        const formData = new FormData()
        formData.append("end_mileage", String(values.end_mileage))
        if (!closeDate) formData.append("end", values.end)
        formData.append("end_fuel", String(values.end_fuel))
        if (values.end_mileage_image instanceof File) {
            formData.append("end_mileage_image", values.end_mileage_image)
        }
        if (force) formData.append("force_unconfirmed", "true")
        setUnconfirmed(null)

        if (isKassaV2) {
            finishWithKassa(formData, Number(values.id))
            return
        }
        setClosing(true)
        patchTripAsync(`${MANAGERS_TRIPS}/${values.id}`, formData)
            .then(onSuccess)
            .catch(handleCloseError)
            .finally(() => setClosing(false))
    }

    return { onSubmit }
}
