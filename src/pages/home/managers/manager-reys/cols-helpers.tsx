import { format } from "date-fns"
import i18n from "@/i18n/i18n"
import type { EmptyLeg } from "./empty-leg-pay-modal"
import type { ManagerOrders } from '@/types/managers'

const HOLAT_COLORS: Record<number, string> = {
    1: "bg-green-500/10 text-green-600 border-transparent",
    2: "bg-gray-500/10 text-gray-500 border-transparent",
}

const ACTIVITY_COLORS: Record<number, string> = {
    1: "bg-green-500/10 text-green-600 border-transparent",
    2: "bg-blue-500/10 text-blue-600 border-transparent",
    3: "bg-orange-500/10 text-orange-600 border-transparent",
    4: "bg-red-500/10 text-red-600 border-transparent",
    5: "bg-yellow-500/10 text-yellow-600 border-transparent",
}

const STATUS_COLORS: Record<number, string> = {
    0: "bg-slate-500/10 text-slate-600 border-transparent dark:text-slate-300",
    1: "bg-sky-500/10 text-sky-600 border-transparent",
    5: "bg-amber-500/10 text-amber-600 border-transparent",
    6: "bg-blue-500/10 text-blue-600 border-transparent",
    7: "bg-violet-500/10 text-violet-600 border-transparent",
    2: "bg-green-500/10 text-green-600 border-transparent",
    3: "bg-red-500/10 text-red-600 border-transparent",
    4: "bg-zinc-500/10 text-zinc-500 border-transparent",
}

const EMPTY_RUN_COLOR = "bg-slate-500/10 text-slate-600 border-transparent dark:text-slate-300"

const isGarajOrTamirActivity = (activity?: number) =>
    activity === 2 || activity === 3


const tashkentDay = (value: string | number) =>
    new Date(new Date(value).getTime() + 5 * 3600 * 1000).toISOString().slice(0, 10)

const legsOf = (r: ManagerOrders): EmptyLeg[] => {
    const row = r as any
    return row.__legs ?? (row.__leg ? [row.__leg] : [])
}

const isEmptyRow = (r: ManagerOrders) => !(r as any).__leg && r.activity === 1 && r.type === 2

const minutesBetween = (start?: string | null, end?: string | null) => {
    if (!start || !end) return 0
    const ms = new Date(end).getTime() - new Date(start).getTime()
    return isNaN(ms) || ms < 0 ? 0 : Math.floor(ms / 60000)
}

const parkingOf = (r: ManagerOrders) => {
    const gps = r.parking_minutes ?? 0
    if (!isEmptyRow(r)) return gps
    return gps + minutesBetween(r.loading_time, r.in_transit_time) + minutesBetween(r.unloading_time, r.completed_time)
}

const startOf = (r: ManagerOrders) =>
    (r as any).__start ?? r.loading_time ?? (isGarajOrTamirActivity(r.activity) ? r.started_time : undefined) ?? r.pending_time

const formatDuration = (start?: string, end?: string, minusMinutes = 0) => {
    if (!start || !end) return "-"

    const ms = new Date(end).getTime() - new Date(start).getTime()

    if (isNaN(ms) || ms < 0) return "-"

    return formatMinutes(Math.max(0, Math.floor(ms / 60000) - minusMinutes))
}

const formatMinutes = (totalMinutes: number) => {
    const days = Math.floor(totalMinutes / 1440)
    const hours = Math.floor((totalMinutes % 1440) / 60)
    const minutes = totalMinutes % 60

    if (days > 0) return i18n.t("trips.units.duration_dhm", { d: days, h: hours, m: minutes })
    if (hours > 0) return i18n.t("trips.units.duration_hm", { h: hours, m: minutes })
    return i18n.t("trips.units.duration_m", { m: minutes })
}

const formatMoment = (value?: string) => {
    if (!value) return "-"
    const date = new Date(value)
    if (isNaN(date.getTime())) return "-"
    return format(date, "dd/MM HH:mm")
}

const formatDay = (value?: string) => {
    if (!value) return "-"
    const date = new Date(value)
    if (isNaN(date.getTime())) return "-"
    return format(date, "dd/MM")
}

export { ACTIVITY_COLORS, EMPTY_RUN_COLOR, STATUS_COLORS, formatDay, formatDuration, formatMinutes, formatMoment, isEmptyRow, isGarajOrTamirActivity, legsOf, parkingOf, startOf, tashkentDay }
