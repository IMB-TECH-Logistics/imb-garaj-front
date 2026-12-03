// @vitest-environment jsdom
import { cleanup, fireEvent, render } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { PnlMatrix } from "../matrix"

const state = vi.hoisted(() => ({
    useGet: { data: undefined as unknown, isLoading: false },
    search: {} as Record<string, string | undefined>,
    navigate: vi.fn(),
}))

vi.mock("@/hooks/useGet", () => ({ useGet: () => state.useGet }))
vi.mock("@tanstack/react-router", () => ({
    useSearch: () => state.search,
    useNavigate: () => state.navigate,
}))
vi.mock("react-i18next", () => ({
    initReactI18next: { type: "3rdParty", init: () => {} },
    useTranslation: () => ({
        t: (k: string, o?: Record<string, unknown>) => (o ? `${k}:${JSON.stringify(o)}` : k),
    }),
}))

const row = (id: number, month: string, income: number, over: Record<string, unknown> = {}) => ({
    id,
    month,
    month_label: month,
    status: id % 2 ? "approved" : "draft",
    unpriced_count: id === 2 ? 3 : 0,
    income: String(income),
    trip_expense: "1000",
    trip_fuel: "400",
    trip_salary: "300",
    trip_other: "300",
    company_vehicle_expense: "50",
    other_expense: "150",
    other: "100",
    profit: String(income - 1150),
    tax_total: "100",
    tax_profit: "40",
    tax_vat: "30",
    tax_payroll: "20",
    tax_cash: "10",
    tax: "0",
    management_total: "200",
    rent_total: "300",
    leasing_total: "0",
    net: String(income - 1750),
    firm_amount: "500",
    dividends: "700",
    owners: [{ kontragent: 7, name: "Ega Bir", dividend: "700" }],
    shares: [],
    ...over,
})

const DATA = [row(1, "2026-08-01", 5000), row(2, "2026-09-01", 6000), row(3, "2026-10-01", 5500)]

beforeEach(() => {
    state.useGet = { data: undefined, isLoading: false }
    state.search = {}
    state.navigate.mockReset()
})
afterEach(cleanup)

const renderIt = () =>
    render(<PnlMatrix onOpen={() => {}} actions={<span>amallar</span>} />)

describe("PnlMatrix snapshot", () => {
    it("yuklanish", () => {
        state.useGet = { data: undefined, isLoading: true }
        expect(renderIt().container.innerHTML).toMatchSnapshot()
    })
    it("bo'sh", () => {
        state.useGet = { data: [], isLoading: false }
        expect(renderIt().container.innerHTML).toMatchSnapshot()
    })
    it("ma'lumot bilan (oylar)", () => {
        state.useGet = { data: DATA, isLoading: false }
        expect(renderIt().container.innerHTML).toMatchSnapshot()
    })
    it("choraklar, hammasi", () => {
        state.useGet = { data: DATA, isLoading: false }
        state.search = { fin_g: "q", fin_p: "0" }
        expect(renderIt().container.innerHTML).toMatchSnapshot()
    })
    it("qatorlar ochilgan + delta o'chirilgan", () => {
        state.useGet = { data: DATA, isLoading: false }
        const r = renderIt()
        for (const k of ["fin_report.lines.trip_expense", "fin_report.lines.tax", "fin_report.dist.investors"]) {
            fireEvent.click(r.getByText(k))
        }
        fireEvent.click(r.getByRole("checkbox"))
        expect(r.container.innerHTML).toMatchSnapshot()
    })
    it("navigatsiya va onOpen", () => {
        state.useGet = { data: DATA, isLoading: false }
        const onOpen = vi.fn()
        const r = render(<PnlMatrix onOpen={onOpen} />)
        fireEvent.click(r.getByText("12 oy"))
        fireEvent.click(r.getByText("Choraklar"))
        fireEvent.click(r.getByText("2026-09-01"))
        expect(state.navigate.mock.calls.map((c) => c[0])).toMatchSnapshot()
        expect(onOpen).toHaveBeenCalledWith(2)
        expect(r.container.innerHTML).toMatchSnapshot()
    })
})
