// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// CLEAN-44 (H19): VehicleTrips bo'linishidan oldingi xulqni qotiruvchi snapshot testi.
// Komponent pul yubormaydi: faqat GET + hisob-kitob; qatorlar JSON ko'rinishida qotirilgan.
type Row = Record<string, unknown>
const state = vi.hoisted(() => ({
    tz: (process.env.TZ = "UTC"),
    log: [] as string[],
    params: { id: "7" } as Record<string, unknown>,
    search: { from_date: "2026-11-01", to_date: "2026-11-30" } as Record<string, unknown> | undefined,
    data: undefined as unknown,
    loading: false,
    getCalls: [] as unknown[][],
    onExpenseClick: undefined as undefined | ((id: number, total?: number | null) => void),
    dialog: [] as unknown[],
}))

vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => ({ t: (k: string) => k }),
}))
vi.mock("@tanstack/react-router", () => ({
    useParams: () => { state.log.push("useParams"); return state.params },
    useSearch: () => { state.log.push("useSearch"); return state.search },
}))
vi.mock("@/hooks/useGet", () => ({
    useGet: (url: string, o?: unknown) => {
        state.log.push("useGet"); state.getCalls.push([url, o])
        return { data: state.data, isLoading: state.loading }
    },
}))
vi.mock("../cols", async (orig) => ({
    ...(await orig<typeof import("../cols")>()),
    useOrderCols: (o: { onExpenseClick: (id: number, total?: number | null) => void }) => {
        state.log.push("useOrderCols"); state.onExpenseClick = o.onExpenseClick
        return [{ header: "H", accessorKey: "date" }]
    },
}))
vi.mock("../expense-dialog", () => ({
    default: (p: Row) => { state.dialog.push(p); return <div data-dialog>{JSON.stringify(p)}</div> },
}))
vi.mock("@/components/ui/datatable", () => ({
    DataTable: (p: { loading?: boolean; data: Row[]; viewAll?: boolean; rowColor?: (r: Row) => string }) => (
        <div data-table data-loading={String(!!p.loading)} data-viewall={String(!!p.viewAll)}>
            {p.data.map((r, i) => (
                <pre key={i} data-cls={p.rowColor?.(r)}>{JSON.stringify(r)}</pre>
            ))}
        </div>
    ),
}))

import VehicleTrips from "../index"

const order = (o: Row = {}) => ({
    id: 1, date: "2026-11-02", expense: 100000, salary_expense: 30000, fuel_expense: 20000, loading_name: "A", unloading_name: "B",
    cargo_type_name: "c", load_at: "2026-11-02T08:00:00", client_name: "Cl", income: 500000, type: 1, total_mileage: 100, fuel_consume: 40, activity: 1, ...o,
})
const trip = (o: Row = {}) => ({
    id: 10, other_expense: 0, start: "2026-11-01", end: "2026-11-10", hidden_order_count: 0, total_expense: 0, other_income: 0, total_mileage: 500,
    start_mileage_image: null, end_mileage_image: null, fuel_consume: 120, orders_trip: [], ...o,
})
const full = [
    trip({
        id: 10, other_fuel: 600000, other_salary: 50000, other_income: 70000, orders_fuel_consume: 60, legs_fuel_consume: 20,
        orders_trip: [
            order({ id: 1 }),
            order({ id: 2, date: "2026-11-01", load_at: "2026-11-01T20:00:00", income: 0, activity: null, fuel_consume: 20, expense: 5000 }),
            order({ id: 3, date: "2026-11-05", load_at: null, type: 2, income: 0 }),
            order({ id: 4, date: "2026-11-08", load_at: "2026-12-30T00:00:00", income: 120000, expense: "700", salary_expense: null, fuel_expense: undefined }),
        ],
        empty_legs: [
            { id: 1, date: "2026-11-03", start: "2026-11-03T10:00:00", idle_start: "2026-11-03T06:30:00", minutes: 90, payment: 15000, idle_payment: 8000, from_place: "X", to_place: "Y", km: 80, fuel_consume: 20 },
            { id: 2, date: "2026-11-04", start: "2026-11-04T10:00:00", idle_start: null, minutes: 0, payment: 0, idle_payment: 0, from_place: null, to_place: null, km: null, fuel_consume: null },
            { id: 3, date: "2026-11-06", start: "2026-11-06T09:00:00", idle_start: null, minutes: 30, payment: 1000, idle_payment: 500, from_place: "P", to_place: null, km: 12, fuel_consume: 0 },
        ],
        other_items: [
            { id: 1, at: "2026-11-02T12:00:00", amount: 1500, category: "yo'l", comment: "" },
            { id: 2, at: "2026-10-01T00:00:00", amount: 700, category: null, comment: "erta" },
            { id: 3, at: "2026-11-09T12:00:00", amount: 300, category: null, comment: "" },
        ],
    }),
    trip({ id: 11, end: null, start: "2026-11-12", hidden_order_count: 3 }),
    trip({ id: 12, end: "2026-11-20", total_mileage: 0, fuel_consume: 0 }),
    trip({ id: 13, end: "2026-11-21", hidden_order_count: 2, other_expense: 5, other_salary: 0, other_fuel: 9000, other_items: [{ id: 9, at: "2026-11-21T00:00:00", amount: 40, category: "k", comment: "c" }] }),
    trip({ id: 14, end: "2026-11-22", total_mileage: 9, orders_trip: [order({ id: 20, date: "2026-11-22", load_at: "2026-11-22T10:00:00", income: 1 })] }),
]
const dump = (c: HTMLElement) => c.innerHTML

beforeEach(() => {
    state.log = []; state.getCalls = []; state.dialog = []; state.loading = false; state.data = undefined
    state.params = { id: "7" }; state.search = { from_date: "2026-11-01", to_date: "2026-11-30" }
})
afterEach(() => cleanup())

describe("VehicleTrips", () => {
    it("yuklanmoqda: faqat loading jadval; dialog yo'q", () => {
        state.loading = true
        const { container } = render(<VehicleTrips />)
        expect(dump(container)).toMatchSnapshot()
    })
    it("bo'sh ma'lumot -> topilmadi + yopiq dialog", () => {
        state.data = []
        const { container } = render(<VehicleTrips />)
        expect(dump(container)).toMatchSnapshot()
        expect(state.dialog.at(-1)).toMatchObject({ tripId: null, totalExpense: null, open: false })
    })
    it("data undefined -> topilmadi", () => {
        const { container } = render(<VehicleTrips />)
        expect(container.textContent).toContain("page.not_found")
    })
    it("to'liq ma'lumot: barcha qator turlari, saralash, qoldiq, jami", () => {
        state.data = full
        const { container } = render(<VehicleTrips />)
        expect(dump(container)).toMatchSnapshot()
    })
    it("so'rov parametrlari va hook chaqiruv tartibi", () => {
        state.data = full
        render(<VehicleTrips />)
        expect(state.getCalls[0]![0]).toBe("dashboard/trip-daily-statistic")
        expect(state.getCalls[0]![1]).toEqual({ params: { vehicle_id: "7", from_date: "2026-11-01", to_date: "2026-11-30" } })
        expect(state.log).toEqual(["useParams", "useSearch", "useGet", "useOrderCols"])
    })
    it("search yo'q -> parametrlar undefined", () => {
        state.search = undefined; state.params = {}
        render(<VehicleTrips />)
        expect(state.getCalls[0]![1]).toEqual({ params: { vehicle_id: undefined, from_date: undefined, to_date: undefined } })
    })
    it("xarajat bosilganda dialog ochiladi, yopilganda yopiladi", () => {
        state.data = full
        render(<VehicleTrips />)
        act(() => state.onExpenseClick!(10, 1234))
        expect(state.dialog.at(-1)).toMatchObject({ tripId: 10, totalExpense: 1234, open: true })
        act(() => state.onExpenseClick!(11))
        expect(state.dialog.at(-1)).toMatchObject({ tripId: 11, totalExpense: null, open: true })
        const p = state.dialog.at(-1) as { onClose: () => void }
        act(() => p.onClose())
        expect(state.dialog.at(-1)).toMatchObject({ tripId: null, totalExpense: null, open: false })
    })
})
