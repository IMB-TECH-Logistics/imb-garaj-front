import { MANAGERS_ORDERS, MANAGERS_TRIPS } from "@/constants/api-endpoints"
import { useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"
import type { ManagerOrders } from '@/types/managers'

export const GPS_SEQUENCE_MODAL_KEY = `${MANAGERS_TRIPS}-gps-sequence`
export const GPS_REBUILD_MODAL_KEY = `${MANAGERS_TRIPS}-gps-rebuild`
export const LOGISTICS_IMPORT_MODAL_KEY = `${MANAGERS_ORDERS}-import-logistics`
export const COMPLETED = 2
export const REYS = 1
export const BUSY = 1
export const fmt = (value?: string | null) => {
    if (!value) return "—"
    const date = new Date(value)
    return isNaN(date.getTime()) ? "—" : format(date, "dd.MM HH:mm")
}

export const errorText = (error: unknown, fallback: string) => {
    const d = (error as { response?: { data?: { detail?: string | undefined; code?: string[] | undefined } | undefined } | undefined } | undefined)?.response?.data
    return d?.detail || d?.code?.[0] || fallback
}

export function useRefreshTrip() {
    const queryClient = useQueryClient()
    return () => {
        queryClient.invalidateQueries({ queryKey: [MANAGERS_ORDERS] })
        queryClient.invalidateQueries({ queryKey: [MANAGERS_TRIPS] })
    }
}

/** Reys tugagan yukli reysmi — faqat shular almashtiriladi. */
export const isSwappable = (r: ManagerOrders) => {
    const row = r
    return !row.__leg && !row.__idle && !row.__garage && r.activity === REYS && r.type === BUSY && r.status === COMPLETED
}
