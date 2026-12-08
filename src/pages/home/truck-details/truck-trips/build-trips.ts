import type { TFunction } from "i18next"
import { sumMoneyBy } from "@/lib/money-math"
import type { TripDailyStatisticType, TripRow } from "./cols"
import { isSalaryHidden, orderRows, pushLegRows, sortRows, tripFuelOf } from "./trip-rows"

const ORDER_TYPE_EMPTY = 2
const ACTIVITY_REYS = 1

export const isUnpriced = (row: TripRow) =>
    !row.is_leg && !row.is_residual && !row.is_summary && row.type !== ORDER_TYPE_EMPTY && (row.activity == null || row.activity === ACTIVITY_REYS) && !(Number(row.income) > 0)

/** Boshqa xarajatlarni eng yaqin reysga taqsimlaydi; reys topilmasa — taqsimlanmagan summa. */
const spreadOtherItems = (trip: TripDailyStatisticType, rows: TripRow[]) => {
    const reysRows = rows.filter((r) => !r.is_leg)
    let unassigned = 0
    trip.other_items?.forEach((item) => {
        const at = new Date(item.at).getTime()
        const amount = Number(item.amount) || 0
        const target = [...reysRows].reverse().find((r) => (r._at as number) <= at) ?? reysRows[0]
        if (!target) {
            unassigned += amount
            return
        }
        target.expense = (Number(target.expense) || 0) + amount
        if (target.hidden_part !== undefined) target.hidden_part += amount // G-104: «boshqa» alohida ko'rsatilmaydi
        else target.rest_expense = (Number(target.rest_expense) || 0) + amount
    })
    return unassigned
}

const buildTrip = (trip: TripDailyStatisticType, t: TFunction) => {
    const fuel = tripFuelOf(trip)
    const { rows, minDate, maxDate } = orderRows(trip, fuel)
    pushLegRows(rows, trip, fuel, t)
    sortRows(rows)

    const ordersIncome = sumMoneyBy(trip.orders_trip ?? [], (val) => Number(val.income) || 0) || 0
    const residualIncome = Number(trip.other_income) || 0
    const residualFuel = fuel.spreadFuel ? 0 : fuel.tripFuel
    const unassigned = spreadOtherItems(trip, rows)
    const residualSalary = Number(trip.other_salary) || 0
    // G-104: oylik ko'rish ruxsati yo'q — oylik qismlari ajratilmagan `hidden_expense` da (jami to'liq)
    const salaryHidden = isSalaryHidden(trip)
    const hiddenExpense = Number(trip.hidden_expense) || 0
    const residualExpense = residualSalary + residualFuel + unassigned + hiddenExpense
    const totalIncome = ordersIncome + residualIncome

    if (residualIncome || residualExpense) {
        rows.push({
            is_residual: true,
            id: `residual-${trip.id}`,
            trip_id: trip.id,
            income: residualIncome,
            expense: residualExpense,
            salary_expense: salaryHidden ? null : residualSalary,
            fuel_expense: residualFuel,
            rest_expense: salaryHidden ? null : unassigned,
            ...(salaryHidden ? { hidden_part: unassigned + hiddenExpense } : {}),
        })
    }

    const fuelPrice = Number(trip.fuel_price) || 0
    if (fuelPrice) {
        rows.forEach((r) => {
            if (r.is_residual) {
                r.expense = (Number(r.expense) || 0) - (Number(r.fuel_expense) || 0)
                r.fuel_money = 0
                return
            }
            r.fuel_money = r.fuel_consume != null ? Math.round((Number(r.fuel_consume) || 0) * fuelPrice) : 0
            r.fuel_price = fuelPrice
            r.expense = r.hidden_part !== undefined ? r.hidden_part + r.fuel_money : (Number(r.salary_expense) || 0) + r.fuel_money + (Number(r.rest_expense) || 0)
        })
    }
    const sumOf = (key: "expense" | "salary_expense" | "fuel_expense" | "rest_expense" | "fuel_money") => sumMoneyBy(rows, (r) => Number(r[key]) || 0)
    rows.push({
        is_summary: true,
        id: trip.id,
        trip_id: trip.id,
        total_expense: sumOf("expense"),
        salary_expense: salaryHidden ? null : sumOf("salary_expense"),
        fuel_expense: sumOf("fuel_expense"),
        rest_expense: salaryHidden ? null : sumOf("rest_expense"),
        total_mileage: trip.total_mileage,
        fuel_consume: trip.fuel_consume,
        fuel_price: fuelPrice || null,
        fuel_money: fuelPrice ? sumOf("fuel_money") : undefined,
        income: totalIncome,
    })

    return {
        id: trip.id,
        minDate,
        maxDate,
        residualIncome,
        residualExpense,
        start: trip.start,
        end: trip.end,
        hiddenOrderCount: trip.hidden_order_count || 0,
        orderCount: trip.orders_trip?.length || 0,
        rows,
    }
}

export type BuiltTrip = ReturnType<typeof buildTrip>

const isEmptyTrip = (trip: BuiltTrip) => {
    const summary = trip.rows[trip.rows.length - 1]
    return (
        trip.orderCount === 0 &&
        !trip.residualIncome &&
        !trip.residualExpense &&
        !Number(summary?.income) &&
        !Number(summary?.total_expense) &&
        !Number(summary?.total_mileage) &&
        !Number(summary?.fuel_consume)
    )
}

export const buildTrips = (data: TripDailyStatisticType[] | undefined, t: TFunction): BuiltTrip[] =>
    (data || []).map((trip) => buildTrip(trip, t)).filter((trip) => (!trip.end ? true : !isEmptyTrip(trip)))
