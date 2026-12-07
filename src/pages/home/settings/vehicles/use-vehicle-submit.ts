import { VEHICLES } from "@/constants/api-endpoints"
import { usePatch } from "@/hooks/usePatch"
import { usePost } from "@/hooks/usePost"
import { format } from "date-fns"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"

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

    const { mutate: postMutate, isPending: isPendingCreate } = usePost({ onSuccess })
    const { mutate: updateMutate, isPending: isPendingUpdate } = usePatch({ onSuccess })
    const isPending = isPendingCreate || isPendingUpdate

    const onSubmit = (values: Record<string, unknown>) => {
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

        if (current?.id) {
            updateMutate(`${VEHICLES}/${current.id}`, formData)
        } else {
            postMutate(VEHICLES, formData)
        }
    }
    return { isPending, onSubmit }
}
