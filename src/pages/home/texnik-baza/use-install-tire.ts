import { TECH_BASE } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { usePost } from "@/hooks/usePost"
import { handleFormError } from "@/lib/show-form-errors"
import { todayIso } from "@/lib/today-iso"
import { useQueryClient } from "@tanstack/react-query"
import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import type { AvailableTire, OldAction } from "./install-types"
import type { Tire } from "./types"

type Target = { position: string; old?: Tire | undefined } | null

export const useInstallTire = (id: number, target: Target, onClose: () => void) => {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const [searchInput, setSearchInput] = useState("")
    const [search, setSearch] = useState("")
    const [lotId, setLotId] = useState<number | null>(null)
    const [date, setDate] = useState(todayIso())
    const [odometer, setOdometer] = useState("")
    const [oldAction, setOldAction] = useState<OldAction>("remove")
    const [errors, setErrors] = useState<Record<string, string>>({})
    const open = target !== null

    useEffect(() => {
        const timer = setTimeout(() => setSearch(searchInput.trim()), 350)
        return () => clearTimeout(timer)
    }, [searchInput])

    useEffect(() => {
        if (!open) return
        setSearchInput("")
        setSearch("")
        setLotId(null)
        setDate(todayIso())
        setOdometer("")
        setOldAction("remove")
        setErrors({})
    }, [open])

    const { data, isLoading } = useGet<AvailableTire[]>(
        `${TECH_BASE}/${id}/tires/available`,
        { params: { search }, enabled: open },
    )
    const list = Array.isArray(data) ? data : []

    const { mutate, isPending } = usePost({
        onSuccess: () => {
            toast.success(t("tb.installed_ok"))
            queryClient.invalidateQueries({
                predicate: (q) => String(q.queryKey[0]).startsWith(TECH_BASE),
            })
            onClose()
        },
        onError: (e: unknown) => {
            const body = (e as { response?: { data?: Record<string, unknown> | undefined } | undefined })
                ?.response?.data
            if (body && typeof body === "object") {
                const next: Record<string, string> = {}
                Object.entries(body).forEach(([k, v]) => {
                    next[k] = Array.isArray(v) ? String(v[0]) : String(v)
                })
                setErrors(next)
            }
            handleFormError(e)
        },
    })

    const submit = () => {
        if (!target || !lotId) return
        setErrors({})
        mutate(`${TECH_BASE}/${id}/tires/install`, {
            lot_id: lotId,
            position: target.position,
            date,
            ...(odometer ? { odometer: Number(odometer) } : {}),
            ...(target.old ? { old_action: oldAction } : {}),
        })
    }

    return {
        open, searchInput, setSearchInput, lotId, setLotId, date, setDate,
        odometer, setOdometer, oldAction, setOldAction, errors,
        list, isLoading, isPending, submit,
    }
}
