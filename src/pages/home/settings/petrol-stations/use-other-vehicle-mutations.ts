import { useDelete } from "@/hooks/useDelete"
import { usePatch } from "@/hooks/usePatch"
import { usePost } from "@/hooks/usePost"
import { toast } from "sonner"
import type { TFunction } from "i18next"
import type { AxiosError } from "axios"

type VehicleApiError = AxiosError<{ detail?: string | undefined; number?: string[] | undefined; fuel?: string[] | undefined }>

type Args = {
    t: TFunction
    setIsAdding: (v: boolean) => void
    setEditingId: (v: number | null) => void
    setNewNumber: (v: string) => void
    setNewComment: (v: string) => void
    setNewFuel: (v: "methane" | "diesel") => void
    setAddError: (v: string) => void
    refetchOtherVehicles: () => Promise<unknown>
    setOtherVehicle: (v: number | "") => void
}

export const useOtherVehicleMutations = (a: Args) => {
    const { t, setIsAdding, setEditingId, setNewNumber, setNewComment, setNewFuel, setAddError } = a
    const closeVehiclePanel = (row: { id: number }) => {
        setIsAdding(false)
        setEditingId(null)
        setNewNumber("")
        setNewComment("")
        setNewFuel("methane")
        setAddError("")
        a.refetchOtherVehicles().then(() => a.setOtherVehicle(row.id))
    }

    const { mutate: deleteOtherVehicle, isPending: isDeleting } = useDelete({
        onSuccess: () => {
            toast.success(t("toast.truck_deleted"))
            setIsAdding(false)
            setEditingId(null)
            setAddError("")
            a.refetchOtherVehicles().then(() => a.setOtherVehicle(""))
        },
        onError: (error: VehicleApiError) => {
            setAddError(error?.response?.data?.detail || t("messages.error"))
        },
    })

    const { mutate: updateOtherVehicle, isPending: isUpdating } = usePatch({
        onSuccess: (row: { id: number }) => {
            toast.success(t("toast.truck_updated"))
            closeVehiclePanel(row)
        },
        onError: (error: VehicleApiError) => {
            const data = error?.response?.data
            setAddError(data?.number?.[0] || data?.fuel?.[0] || t("messages.error"))
        },
    })

    const { mutate: createOtherVehicle, isPending: isCreating } = usePost({
        onSuccess: (row: { id: number }) => {
            toast.success(t("toast.truck_added"))
            closeVehiclePanel(row)
        },
        onError: (error: VehicleApiError) => {
            setAddError(error?.response?.data?.number?.[0] || t("messages.error"))
        },
    })

    return { deleteOtherVehicle, isDeleting, updateOtherVehicle, isUpdating, createOtherVehicle, isCreating }
}
