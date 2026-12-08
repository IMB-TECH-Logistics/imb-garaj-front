import { describe, expect, it } from "vitest"
import type { TFunction } from "i18next"
import { buildTrips } from "../build-trips"
import type { TripDailyStatisticType } from "../cols"

// G-104: oylik ko'rish ruxsati yo'q foydalanuvchiga server oylik maydonlarini null qiladi va
// oylik qismlarini (bo'sh yurish to'lovi + reysga bog'lanmagan oylik) `hidden_expense` da beradi.
// Jamilar ruxsatli foydalanuvchidagi bilan bir xil bo'lishi kerak.
const t = ((k: string) => k) as unknown as TFunction

const visible = (fuelPrice = 0): TripDailyStatisticType[] => [{
    id: 10, start: "2026-11-01", end: "2026-11-10", other_expense: 52000, other_salary: 50000, other_income: 0, other_fuel: 0,
    fuel_price: fuelPrice, hidden_order_count: 0, total_mileage: 100, fuel_consume: 50, orders_fuel_consume: 40, legs_fuel_consume: 10,
    orders_trip: [{ id: 1, date: "2026-11-02", expense: 100000, salary_expense: 30000, fuel_expense: 20000, income: 500000, fuel_consume: 40, type: 1 }],
    empty_legs: [{ id: 1, date: "2026-11-03", start: "2026-11-03T10:00:00", idle_start: "2026-11-03T06:00:00", minutes: 60, payment: 15000, idle_payment: 8000, from_place: "X", to_place: "Y", km: 10, fuel_consume: 10 }],
    other_items: [{ id: 1, at: "2026-11-02T12:00:00", amount: 1500, category: "yo'l", comment: "" }],
} as unknown as TripDailyStatisticType]

// backend `strip_trip_daily_salary` bilan bir xil o'zgartirish
const hidden = (fuelPrice = 0): TripDailyStatisticType[] => visible(fuelPrice).map((tr) => ({
    ...tr,
    hidden_expense: 15000 + 8000 + 50000,
    other_expense: 52000 - 50000,
    salary_expense: null,
    other_salary: null,
    empty_legs: tr.empty_legs!.map((l) => ({ ...l, payment: null, idle_payment: null })),
    orders_trip: tr.orders_trip!.map((o) => ({ ...o, salary_expense: null })),
} as unknown as TripDailyStatisticType))

const summary = (d: TripDailyStatisticType[]) => buildTrips(d, t)[0]!.rows.at(-1)!

describe("G-104 mashina reyslari: oylik yashirin", () => {
    it.each([0, 10000])("jami xarajat ruxsatli bilan teng (fuel_price=%s)", (fp) => {
        expect(summary(hidden(fp)).total_expense).toBe(summary(visible(fp)).total_expense)
    })
    it("oylik va «boshqa» ustunlari null («—»), yoqilg'i ko'rinadi", () => {
        const rows = buildTrips(hidden(), t)[0]!.rows
        for (const r of rows) {
            expect(r.salary_expense ?? null).toBeNull()
            if (!r.is_summary && !r.is_leg) expect(r.rest_expense).toBeNull()
        }
        expect(summary(hidden()).rest_expense).toBeNull()
        expect(summary(hidden()).fuel_expense).toBe(summary(visible()).fuel_expense)
    })
    it("ruxsatli foydalanuvchida oylik ko'rinadi (o'zgarmagan)", () => {
        expect(summary(visible()).salary_expense).toBe(30000 + 15000 + 8000 + 50000)
    })
})
