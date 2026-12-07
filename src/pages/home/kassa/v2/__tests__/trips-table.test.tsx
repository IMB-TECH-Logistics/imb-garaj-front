// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// CLEAN-44 (H17): TripsTable bo'linishidan oldingi xulqni qotiruvchi snapshot + SUBMIT (unreject POST) testi.
type Row = Record<string, unknown>
type Col = { header: string; id?: string; accessorKey?: string; cell?: (c: { row: { original: Row } }) => ReactNode }
const state = vi.hoisted(() => ({
    search: {} as Record<string, unknown>,
    period: {} as Record<string, string | undefined>,
    cashier: false,
    list: undefined as unknown,
    loading: false,
    summary: undefined as unknown,
    posting: false,
    getCalls: [] as unknown[][],
    postCalls: [] as unknown[][],
    navigate: vi.fn(),
    open: [] as string[],
    toast: vi.fn(),
    toastErr: vi.fn(),
    mq: { matches: true, listeners: [] as (() => void)[] },
}))

vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => ({ t: (k: string, o?: Record<string, unknown>) => (o ? `${k}:${JSON.stringify(o)}` : k) }),
}))
vi.mock("sonner", () => ({ toast: { success: (m: string) => state.toast(m), error: (m: string) => state.toastErr(m) } }))
vi.mock("@tanstack/react-router", () => ({
    useSearch: () => state.search,
    useNavigate: () => state.navigate,
}))
vi.mock("@/hooks/useModal", () => ({ useModal: (key: string) => ({ openModal: () => state.open.push(key) }) }))
vi.mock("@/hooks/useGet", () => ({
    useGet: (url: string, o?: unknown) => { state.getCalls.push([url, o]); return { data: state.list, isLoading: state.loading } },
}))
vi.mock("../api", async (orig) => ({
    ...(await orig<typeof import("../api")>()),
    useKassaRoles: () => ({ cashier: state.cashier }),
    usePeriod: () => state.period,
    useTripSummary: () => ({ data: state.summary }),
    useKassaPost: () => ({ mutate: (...a: unknown[]) => state.postCalls.push(a), isPending: state.posting }),
}))
vi.mock("@/components/custom/table-actions", () => ({
    default: (p: { onUndo: () => void }) => <button data-undo onClick={p.onUndo}>UNDO</button>,
}))
vi.mock("@/components/ui/combobox", () => ({
    Combobox: (p: { label: string; options: unknown; value: unknown; setValue: (v: unknown) => void }) => (
        <button data-combo onClick={() => p.setValue(p.value ? null : p.label === "fin.kv2.trip_state_label" ? "closed" : "01A123BC")}>{p.label}:{JSON.stringify(p.options)}:{String(p.value)}</button>
    ),
}))
vi.mock("../close-detail-modal", () => ({
    DETAIL_MODAL: "kassa-v2-close-detail",
    TRIP_EXP_MODAL: "kassa-v2-trip-expenses",
    TripExpensesModal: (p: { trip: unknown }) => <div data-exp>{JSON.stringify(p.trip)}</div>,
    CloseDetailModal: (p: { row: unknown }) => <div data-detail>{JSON.stringify(p.row)}</div>,
}))
vi.mock("@/components/ui/datatable", () => ({
    DataTable: (p: {
        columns: Col[]; data?: Row[]; loading?: boolean; head: ReactNode; rowAction: (r: Row) => ReactNode; onRowClick: (r: Row) => void
        paginationProps: unknown; wrapperClassName: string; tableWrapperClassName: string; numeration: boolean; stickyActions: boolean
    }) => (
        <div data-loading={String(p.loading)} data-sticky={String(p.stickyActions)} data-pg={JSON.stringify(p.paginationProps)} data-cls={`${p.wrapperClassName}|${p.tableWrapperClassName}|${p.numeration}`}>
            <div data-head>{p.head}</div>
            <table>
                <thead><tr>{p.columns.map((c, i) => <th key={i}>{c.header}</th>)}</tr></thead>
                <tbody>
                    {(p.data ?? []).map((r) => (
                        <tr key={String(r.id)} onClick={() => p.onRowClick(r)}>
                            {p.columns.map((c, i) => <td key={i}>{c.cell!({ row: { original: r } })}</td>)}
                            <td data-actions>{p.rowAction(r)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    ),
}))

import { TripsTable } from "../trips-table"

const req = (o: Row = {}) => ({
    id: 100, kind: "avans", status: 10, amount: "500000", rejected_comment: null, can_unreject: false, reverse_tx: null,
    driver_name: "Ali", comment: null, created: "2026-12-01T09:00:00Z", paid_by_name: null, ...o,
})
const trip = (o: Row = {}) => ({
    id: 1, driver: 3, driver_name: "Ali Valiyev", plate: "01A123BC", start: "2026-11-01", end: "2026-11-10", created: "2026-11-01",
    status: "yolda", given: 1200000, avans_request: null, close_request: null, salary_paid: 0, carried: 0, left_after_close: null, ...o,
})
const trips = [
    trip({ id: 1 }),
    trip({ id: 2, status: "avans_kutilmoqda", end: null, avans_request: req() }),
    trip({ id: 3, status: "avans_rad_etildi", avans_request: req({ status: -10, rejected_comment: "Mumkin emas", can_unreject: true }) }),
    trip({ id: 4, status: "yopilmoqda", close_request: req({ id: 101, kind: "close", status: 10 }) }),
    trip({ id: 5, status: "rad_etildi", close_request: req({ id: 102, kind: "close", status: -10, rejected_comment: "Xato", can_unreject: true }) }),
    trip({ id: 6, status: "yopildi", salary_paid: 300000, carried: 50000, left_after_close: 12000, close_request: req({ id: 103, kind: "close", status: 20, reverse_tx: 77 }) }),
    trip({ id: 7, status: "yopildi", salary_paid: 0, carried: 0 }),
    trip({ id: 8, status: "yopildi", salary_paid: 100, carried: 0 }),
    trip({ id: 9, status: "yopildi", salary_paid: 0, carried: 900 }),
    trip({ id: 10, plate: null, driver_name: null, status: "yolda", avans_request: req({ id: 104, status: -10, can_unreject: true }), close_request: req({ id: 105, kind: "close", status: 10 }) }),
    trip({ id: 11, status: "noma'lum" }),
]
const clean = (s: string) => s.replace(/id="[^"]*"|aria-[a-z]+="[^"]*"|for="[^"]*"/g, "")
const mount = (extra: Partial<Parameters<typeof TripsTable>[0]> = {}) => {
    const fns = { onPay: vi.fn(), onReject: vi.fn(), onReverse: vi.fn() }
    const r = render(<TripsTable switcher={<b>SW</b>} {...fns} {...extra} />)
    return { ...r, ...fns }
}
const dump = (c: HTMLElement) => clean(c.innerHTML)

beforeEach(() => {
    Object.assign(state, {
        search: {}, period: {}, cashier: false, list: undefined, loading: false, summary: undefined, posting: false,
        getCalls: [], postCalls: [], open: [],
    })
    state.mq.matches = true; state.mq.listeners = []
    for (const f of [state.navigate, state.toast, state.toastErr]) f.mockClear()
    window.matchMedia = ((q: string) => ({
        media: q,
        get matches() { return state.mq.matches },
        addEventListener: (_: string, l: () => void) => state.mq.listeners.push(l),
        removeEventListener: (_: string, l: () => void) => { state.mq.listeners = state.mq.listeners.filter((x) => x !== l) },
    })) as unknown as typeof window.matchMedia
})
afterEach(() => cleanup())

describe("TripsTable render", () => {
    it("yuklanmoqda", () => { state.loading = true; expect(dump(mount().container)).toMatchSnapshot() })
    it("bo'sh", () => { state.list = { results: [], total_pages: 1 }; expect(dump(mount().container)).toMatchSnapshot() })
    it("barcha holatlar, kassir emas", () => {
        state.list = { results: trips, total_pages: 4 }; state.summary = { plates: ["01A123BC", "10B456CD"] }
        state.search = { page: 2, page_size: 25 }; state.period = { from_date: "2026-11-01", to_date: "2026-11-30" }
        expect(dump(mount().container)).toMatchSnapshot()
        expect(state.getCalls.filter((c) => c[0] === "checkout/kassa-v2/trips").map((c) => JSON.stringify(c[1]))).toMatchSnapshot()
    })
    it("barcha holatlar, kassir", () => {
        state.cashier = true; state.list = { results: trips, total_pages: 4 }
        expect(dump(mount({ actions: <i>ACT</i> }).container)).toMatchSnapshot()
    })
    it("tor ekran: stickyActions o'chiq; o'zgarishga javob beradi", () => {
        state.mq.matches = false; state.list = { results: [trips[0]], total_pages: 1 }
        const { container } = mount()
        const before = dump(container)
        state.mq.matches = true
        act(() => state.mq.listeners.forEach((l) => l()))
        expect([before, dump(container)]).toMatchSnapshot()
    })
    it("yuborilmoqda (undo tugmasi o'chiq)", () => {
        state.posting = true; state.list = { results: [trips[2]], total_pages: 1 }
        expect(dump(mount().container)).toMatchSnapshot()
    })
})

describe("TripsTable SUBMIT / xulq", () => {
    it("rad etilgan avansni qaytarish: POST url, tana, toast", () => {
        state.list = { results: [trips[2]], total_pages: 1 }
        mount()
        fireEvent.click(screen.getByText("fin.kv2.undo_reject"))
        expect(state.postCalls.length).toBe(1)
        const [url, body, opts] = state.postCalls[0] as [string, object, { onSuccess: () => void; onError: (e: unknown) => void }]
        expect([url, body]).toEqual(["checkout/kassa-v2/requests/100/unreject", {}])
        opts.onSuccess()
        expect(state.toast).toHaveBeenCalledWith("fin.kv2.unreject_done")
        opts.onError({ response: { data: { detail: "Xato yuz berdi" } } })
        expect(state.toastErr.mock.calls).toMatchSnapshot()
    })
    it("rad etilgan yopish so'rovini qaytarish", () => {
        state.list = { results: [trips[4]], total_pages: 1 }
        mount()
        fireEvent.click(screen.getByText("fin.kv2.undo_reject"))
        expect(state.postCalls[0]!.slice(0, 2)).toEqual(["checkout/kassa-v2/requests/102/unreject", {}])
    })
    it("kassir: avans berish va rad etish", () => {
        state.cashier = true; state.list = { results: [trips[1]], total_pages: 1 }
        const { onPay, onReject } = mount()
        fireEvent.click(screen.getByText("fin.kv2.give_advance_btn"))
        fireEvent.click(screen.getByText("kassa.reject"))
        expect(onPay.mock.calls).toMatchSnapshot()
        expect(onReject.mock.calls).toMatchSnapshot()
    })
    it("yopilgan reys: teskari (reverse) chaqiruvi", () => {
        state.list = { results: [trips[5]], total_pages: 1 }
        const { onReverse } = mount()
        fireEvent.click(document.querySelector("[data-undo]")!)
        expect(onReverse.mock.calls).toMatchSnapshot()
    })
    it("qator bosilganda: yopish so'rovi bor -> tafsilot modali; yo'q -> xarajatlar modali", () => {
        state.list = { results: [trips[3], trips[0]], total_pages: 1 }
        const { container } = mount()
        fireEvent.click(container.querySelectorAll("tbody tr")[0]!)
        const a = dump(container)
        fireEvent.click(container.querySelectorAll("tbody tr")[1]!)
        expect([state.open, a, dump(container)]).toMatchSnapshot()
    })
    it("«Yopish» tugmasi", () => {
        state.cashier = true; state.list = { results: [trips[3]], total_pages: 1 }
        mount()
        fireEvent.click(screen.getByText("fin.kv2.close_btn"))
        // tugma + qator onClick (event bubbling) ikki marta ochadi — eski xulq
        expect(state.open).toEqual(["kassa-v2-close-detail", "kassa-v2-close-detail"])
    })
    it("mashina filtri: so'rov parametri o'zgaradi", () => {
        state.list = { results: [trips[0]], total_pages: 1 }; state.summary = { plates: ["01A123BC"] }
        mount()
        fireEvent.click(document.querySelector("[data-combo]")!)
        expect(state.getCalls.filter((c) => c[0] === "checkout/kassa-v2/trips").map((c) => JSON.stringify(c[1]))).toMatchSnapshot()
    })
    it("G-96: yopilganlar filtri — state=closed, sana tartibi (ordering yo'q), sahifa tashlanadi", () => {
        state.list = { results: [trips[0]], total_pages: 1 }
        mount()
        const combos = document.querySelectorAll("[data-combo]")
        expect(combos).toHaveLength(2)
        fireEvent.click(combos[1]!)
        const last = state.getCalls.filter((c) => c[0] === "checkout/kassa-v2/trips").at(-1)![1] as { params: Record<string, unknown> }
        expect(last.params.state).toBe("closed")
        expect(last.params.ordering).toBeUndefined()
        expect(state.navigate).toHaveBeenCalledTimes(1)
        fireEvent.click(document.querySelectorAll("[data-combo]")[1]!)
        const back = state.getCalls.filter((c) => c[0] === "checkout/kassa-v2/trips").at(-1)![1] as { params: Record<string, unknown> }
        expect(back.params.state).toBeUndefined()
        expect(back.params.ordering).toBe("status")
    })
    it("filtr o'zgarsa sahifa tashlanadi (navigate), birinchi marta davr yozilsa yo'q", () => {
        state.list = { results: [trips[0]], total_pages: 1 }
        const { rerender } = render(<TripsTable switcher={null} onPay={vi.fn()} onReject={vi.fn()} onReverse={vi.fn()} />)
        expect(state.navigate).not.toHaveBeenCalled()
        state.period = { from_date: "2026-11-01", to_date: "2026-11-30" }
        rerender(<TripsTable switcher={null} onPay={vi.fn()} onReject={vi.fn()} onReverse={vi.fn()} />)
        expect(state.navigate).not.toHaveBeenCalled()
        state.period = { from_date: "2026-10-01", to_date: "2026-10-31" }
        rerender(<TripsTable switcher={null} onPay={vi.fn()} onReject={vi.fn()} onReverse={vi.fn()} />)
        expect(state.navigate).toHaveBeenCalledTimes(1)
        const arg = state.navigate.mock.calls[0]![0] as { search: (p: Record<string, unknown>) => unknown }
        expect(arg.search({ page: 3, x: 1 })).toEqual({ page: undefined, x: 1 })
    })
})
