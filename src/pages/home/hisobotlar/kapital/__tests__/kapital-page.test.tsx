// @vitest-environment jsdom
import { cleanup, fireEvent, render } from "@testing-library/react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"

const state: { value: { data: unknown; isLoading: boolean; isError: boolean } } = {
    value: { data: undefined, isLoading: true, isError: false },
}
vi.mock("@/hooks/useGet", () => ({ useGet: () => state.value }))
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn() }))
vi.mock("@/lib/today-iso", async (orig) => ({
    ...(await orig<object>()),
    todayDate: () => new Date(2026, 10, 15),
}))

import KapitalPage from "../index"

const tri = (b: number, n: number) => ({ bank: b, naqd: n, total: b + n })
const kap = { bank: 100, naqd: 50, total: 150, weighted: 138 }
const full = (unexplained: number) => ({
    month: "2026-11",
    start: { date: "2026-11-01", kapital: kap },
    end: { date: "2026-11-30", kapital: { ...kap, total: 200 } },
    change: { bank: 30, naqd: 20, total: 50, weighted: 47 },
    unexplained: { total: unexplained, note: unexplained ? "izoh" : "" },
    report: { id: 7, status: "x", net: 1, dividends: 0 },
    bridge: [
        { key: "open", label: "Boshida", sign: "", ...tri(100, 50), note: "", source: "", details: [] },
        { key: "profit", label: "Foyda", sign: "+", ...tri(30, 20), note: "n1", source: "", details: [{ label: "D1", ...tri(1, 2) }] },
        { key: "unexplained", label: "Farq", sign: "", ...tri(0, unexplained), note: "", source: "", details: [] },
        { key: "close", label: "Oxirida", sign: "", ...tri(130, 70), note: "", source: "", details: [] },
    ],
    sources: [
        {
            key: "a", label: "Kassa", section: "aktiv", source: "", effect: tri(5, 5), start: tri(1, 1), end: tri(2, 2),
            details: [{ id: 1, label: "det", effect: tri(1, 1) }],
        },
    ],
})

beforeAll(() => {
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} })
})
afterEach(cleanup)

describe("KapitalPage render snapshot", () => {
    it("yuklanish", () => {
        state.value = { data: undefined, isLoading: true, isError: false }
        expect(render(<KapitalPage />).container.innerHTML).toMatchSnapshot()
    })
    it("xato", () => {
        state.value = { data: undefined, isLoading: false, isError: true }
        expect(render(<KapitalPage />).container.innerHTML).toMatchSnapshot()
    })
    it("bo'sh", () => {
        state.value = { data: undefined, isLoading: false, isError: false }
        expect(render(<KapitalPage />).container.innerHTML).toMatchSnapshot()
    })
    it("ma'lumot bilan (muvozanatda)", () => {
        state.value = { data: full(0), isLoading: false, isError: false }
        expect(render(<KapitalPage />).container.innerHTML).toMatchSnapshot()
    })
    it("ma'lumot bilan (farq bor, qatorlar ochilgan)", () => {
        state.value = { data: full(500), isLoading: false, isError: false }
        const r = render(<KapitalPage />)
        fireEvent.click(r.getByText("Foyda"))
        fireEvent.click(r.getByText("Kassa"))
        expect(r.container.innerHTML).toMatchSnapshot()
    })
    it("ma'lumot bilan, manbalarsiz", () => {
        state.value = { data: { ...full(0), sources: [] }, isLoading: false, isError: false }
        const r = render(<KapitalPage />)
        fireEvent.click(r.getByTitle("Keyingi oy"))
        expect(r.container.innerHTML).toMatchSnapshot()
    })
})
