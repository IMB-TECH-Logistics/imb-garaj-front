import { format } from "date-fns"
import type { TFunction } from "i18next"
import type { TripDailyStatisticType, TripRow, TripOrderRow } from "./cols"

export type TripFuel = { tripFuel: number; fuelLitres: number; spreadFuel: boolean }

export const tripFuelOf = (trip: TripDailyStatisticType): TripFuel => {
    const tripFuel = Number(trip.other_fuel) || 0
    const fuelLitres = (Number(trip.orders_fuel_consume) || 0) + (Number(trip.legs_fuel_consume) || 0)
    return { tripFuel, fuelLitres, spreadFuel: tripFuel > 0 && fuelLitres > 0 }
}

/** G-104: server `hidden_expense` ni faqat oylik ko'rish ruxsati yo'q foydalanuvchiga qaytaradi. */
export const isSalaryHidden = (trip: { hidden_expense?: unknown }) => trip.hidden_expense !== undefined && trip.hidden_expense !== null

const fuelShare = (f: TripFuel, litres: unknown) =>
    f.spreadFuel ? Math.round((f.tripFuel * (Number(litres) || 0)) / f.fuelLitres) : 0

/** Reys qatorlari + eng erta/kech sana. */
export const orderRows = (trip: TripDailyStatisticType, f: TripFuel) => {
    let minDate = ""
    let maxDate = ""
    const rows: TripRow[] = []
    trip.orders_trip?.forEach((order, idx) => {
        const share = fuelShare(f, order.fuel_consume)
        // G-104: oylik yashirin (server `hidden_expense` beradi) — oylik va boshqa xarajat ajratilmaydi («—»), faqat jamiga kiradi
        const hidden = isSalaryHidden(trip)
        const nonFuel = (Number(order.expense) || 0) - (Number(order.fuel_expense) || 0)
        rows.push({
            ...order,
            expense: (Number(order.expense) || 0) + share,
            fuel_expense: (Number(order.fuel_expense) || 0) + share,
            rest_expense: hidden ? null : nonFuel - (Number(order.salary_expense) || 0),
            ...(hidden ? { hidden_part: nonFuel } : {}),
        })
        if (idx === 0) {
            minDate = order.date
            maxDate = order.date
        } else {
            if (order.date < minDate) minDate = order.date
            if (order.date > maxDate) maxDate = order.date
        }
    })
    return { rows, minDate, maxDate }
}

/** Bo'sh yo'l (leg) va kutish qatorlarini `rows` ga qo'shadi. */
export const pushLegRows = (rows: TripRow[], trip: TripDailyStatisticType, f: TripFuel, t: TFunction) => {
    trip.empty_legs?.forEach((leg) => {
        const idlePay = Number(leg.idle_payment) || 0
        if (leg.idle_start) {
            const hours = Math.round((new Date(leg.start).getTime() - new Date(leg.idle_start).getTime()) / 360000) / 10
            rows.push({
                is_leg: true,
                id: `idle-${leg.id}`,
                date: format(new Date(leg.idle_start), "yyyy-MM-dd"),
                start: leg.idle_start,
                loading_name: leg.from_place || "—",
                unloading_name: leg.from_place || "—",
                client_name: `${t("status.idle_stop")}${hours > 0 ? ` · ${hours} ${t("fleet.hours_short")}` : ""}`,
                total_mileage: null,
                fuel_consume: null,
                income: 0,
                expense: idlePay,
                salary_expense: leg.idle_payment === null ? null : idlePay, // G-104: yashirin
                fuel_expense: 0,
                rest_expense: 0,
            })
        }
        const share = fuelShare(f, leg.fuel_consume)
        const pay = (Number(leg.payment) || 0) + (leg.idle_start ? 0 : idlePay)
        if (!leg.minutes && !Number(leg.km) && !pay && !share) return
        rows.push({
            is_leg: true,
            id: `leg-${leg.id}`,
            date: leg.date,
            start: leg.start,
            loading_name: leg.from_place || "—",
            unloading_name: leg.to_place || "—",
            client_name: t("trips.managers.empty_run"),
            total_mileage: leg.km,
            fuel_consume: leg.fuel_consume,
            income: 0,
            expense: share + pay,
            salary_expense: leg.payment === null ? null : pay, // G-104: yashirin (summa aylanma hidden_expense da)
            fuel_expense: share,
            rest_expense: 0,
        })
    })
}

const sortKey = (r: TripRow) => {
    const dayStart = new Date(`${r.date}T06:00:00`).getTime()
    const at = new Date((r.is_leg ? r.start : (r as TripOrderRow).load_at) as string).getTime()
    if (Number.isNaN(at)) return dayStart
    if (r.is_leg) return at
    const days = (at - dayStart) / 86400000
    return days >= -1.25 && days <= 2.75 ? at : dayStart
}

/** Saralash kalitini qo'yadi va qatorlarni vaqt bo'yicha tartiblaydi. */
export const sortRows = (rows: TripRow[]) => {
    rows.forEach((r) => {
        r._at = sortKey(r)
        if (!r.is_leg && (r as TripOrderRow).load_at && r._at !== new Date(`${r.date}T06:00:00`).getTime()) r.date = format(new Date(r._at), "yyyy-MM-dd")
    })
    rows.sort((x, y) => (x._at as number) - (y._at as number))
}
