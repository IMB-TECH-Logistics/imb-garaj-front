import { VEHICLES } from "@/constants/api-endpoints"
import { usePatch } from "@/hooks/usePatch"
import { usePost } from "@/hooks/usePost"
import { handleFormError } from "@/lib/show-form-errors"
import { format } from "date-fns"
import { useState } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"

/** G-36: haydovchi boshqa mashinada turibdi — server 409 + shu ma'lumotni qaytaradi, foydalanuvchi tasdiqlaydi. */
export type DriverTransfer = { driver_name: string; vehicle_number: string }

const transferOf = (e: unknown): DriverTransfer | null => {
    const r = (e as { response?: { status?: number | undefined; data?: Record<string, unknown> | undefined } | undefined } | undefined)?.response
    if (r?.status !== 409 || r.data?.code !== "driver_on_other_vehicle") return null
    return { driver_name: String(r.data.driver_name ?? ""), vehicle_number: String(r.data.vehicle_number ?? "") }
}

const LEGACY_PHOTO_KEY = /^(truck|license|trailer)_(front|back)$/

export const useVehicleSubmit = ({
    current,
    reset,
    clearKey,
    closeModal,
    refetch,
    onCreated,
}: {
    current: (Record<string, unknown> & { id?: number | undefined }) | undefined
    reset: () => void
    clearKey: (key: string) => void
    closeModal: () => void
    refetch: () => void
    /** Yangi mashina yaratilgach (investor/ijara biriktirish) */
    onCreated?: ((res?: { id?: number | undefined }) => void) | undefined
}) => {
    const { t } = useTranslation()
    const onSuccess = (res?: { id?: number | undefined }) => {
        if (!current?.id) onCreated?.(res)
        toast.success(
            current?.id ? t("toast.truck_updated") : t("toast.truck_added"),
        )
        reset()
        clearKey(VEHICLES)
        closeModal()
        refetch()
    }

    const [transfer, setTransfer] = useState<DriverTransfer | null>(null)
    const [lastValues, setLastValues] = useState<Record<string, unknown> | null>(null)
    const onError = (e: unknown) => {
        const t409 = transferOf(e)
        if (t409) setTransfer(t409)
        else handleFormError(e)
    }

    const { mutate: postMutate, isPending: isPendingCreate } = usePost({ onSuccess, onError })
    const { mutate: updateMutate, isPending: isPendingUpdate } = usePatch({ onSuccess, onError })
    const isPending = isPendingCreate || isPendingUpdate

    const onSubmit = (values: Record<string, unknown>, confirmed = false) => {
        setLastValues(values)
        setTransfer(null)
        const formData = new FormData()

        Object.entries(values).forEach(([key, value]) => {
            if (LEGACY_PHOTO_KEY.test(key) || key.startsWith("inv_") || key.startsWith("rent_")) {
                return
            }
            if (value === undefined || value === null || value === "") {
                return
            }
            if (key === "registered_date") {
                formData.append(key, format(new Date(value as string), "yyyy-MM-dd"))
                return
            }
            formData.append(key, String(value))
        })

        if (confirmed) formData.append("driver_transfer_confirmed", "true")

        if (current?.id) {
            updateMutate(`${VEHICLES}/${current.id}`, formData)
        } else {
            postMutate(VEHICLES, formData)
        }
    }
    const confirmTransfer = () => {
        if (lastValues) onSubmit(lastValues, true)
    }
    return { isPending, onSubmit, transfer, confirmTransfer, cancelTransfer: () => setTransfer(null) }
}
