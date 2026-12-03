// @vitest-environment jsdom
import { cleanup, fireEvent, render } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// CLEAN-44 (H19): PetrolStationDetail bo'linishidan oldingi xulqni qotiruvchi snapshot + handler testi.
type Row = Record<string, unknown>
const state = vi.hoisted(() => ({
    order: [] as string[],
    params: { id: "5" } as Record<string, string>,
    search: {} as Record<string, unknown>,
    control: true,
    station: undefined as unknown,
    stationError: undefined as unknown,
    stats: undefined as unknown,
    flows: undefined as unknown,
    loading: false,
    gets: [] as unknown[][],
    navigate: vi.fn(),
    opened: [] as string[],
    editOpen: vi.fn(),
    editCur: undefined as unknown,
    refetch: [] as unknown[],
    deleteProps: undefined as unknown,
}))

vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => ({ t: (k: string) => k }),
}))
vi.mock("@tanstack/react-router", () => ({
    useNavigate: () => { state.order.push("useNavigate"); return state.navigate },
    useParams: () => { state.order.push("useParams"); return state.params },
    useSearch: () => { state.order.push("useSearch"); return state.search },
}))
vi.mock("@tanstack/react-query", () => ({
    useQueryClient: () => { state.order.push("useQueryClient"); return { refetchQueries: (a: { predicate: (q: unknown) => boolean }) => state.refetch.push([a.predicate({ queryKey: ["petrol-stations/1"] }), a.predicate({ queryKey: ["x"] })]) } },
}))
vi.mock("@/constants/useUser", () => ({ useHasAction: (k: string) => { state.order.push(`useHasAction:${k}`); return state.control } }))
vi.mock("@/hooks/useGet", () => ({
    useGet: (url: string, o: unknown) => {
        state.order.push("useGet"); state.gets.push([url, o])
        if (url.endsWith("/stats")) return { data: state.stats }
        if (url.endsWith("/cash-flows")) return { data: state.flows, isLoading: state.loading }
        return { data: state.station, error: state.stationError }
    },
}))
vi.mock("@/hooks/useModal", () => ({ useModal: (k: string) => { state.order.push(`useModal:${k}`); return { openModal: () => state.opened.push(k) } } }))
vi.mock("../edit-cashflow-modal", () => ({
    default: () => <i data-edit-modal />,
    useEditCashFlowStore: () => { state.order.push("useEditCashFlowStore"); return { open: state.editOpen, get: () => state.editCur } },
}))
vi.mock("../cashflow-cols", () => ({ useStationCashFlowColumns: () => { state.order.push("useStationCashFlowColumns"); return [{ header: "H", accessorKey: "id" }] } }))
vi.mock("../detail-stats", () => ({ StationStatsCards: (p: { stats: unknown }) => <div data-stats>{JSON.stringify(p.stats)}</div> }))
vi.mock("../top-up-modal", () => ({ default: (p: { stationId: number }) => <i data-topup={p.stationId} /> }))
vi.mock("../add-expense-modal", () => ({ default: (p: { stationId: number }) => <i data-expense={p.stationId} /> }))
vi.mock("@/components/as-params/date-picker-range", () => ({ default: (p: { from: string; to: string }) => <i data-range={`${p.from}|${p.to}`} /> }))
vi.mock("@/components/custom/empty-box", () => ({ default: (p: { height: string }) => <i data-empty={p.height} /> }))
vi.mock("@/components/custom/modal", () => ({
    default: (p: { title: string; modalKey: string; size: string; children: ReactNode }) => <div data-modal={`${p.modalKey}|${p.title}|${p.size}`}>{p.children}</div>,
}))
vi.mock("@/components/custom/delete-modal", () => ({ default: (p: Row) => { state.deleteProps = p; return <i data-delete={`${p.path}|${p.id}|${p.modalKey}|${p.disableRefetch}`} /> } }))
vi.mock("@/components/custom/table-actions", () => ({
    default: (p: { onEdit: () => void; onDelete: () => void }) => <><button data-edit onClick={p.onEdit} /><button data-del onClick={p.onDelete} /></>,
}))
vi.mock("@/components/ui/select-primitives", () => ({
    Select: (p: { value: string; onValueChange: (v: string) => void; children: ReactNode }) => <div data-select={p.value}><button data-pick onClick={() => p.onValueChange("expenses")} />{p.children}</div>,
    SelectTrigger: (p: { children: ReactNode }) => <div>{p.children}</div>,
    SelectValue: () => <i />,
    SelectContent: (p: { children: ReactNode }) => <ul>{p.children}</ul>,
    SelectItem: (p: { value: string; children: ReactNode }) => <li data-item={p.value}>{p.children}</li>,
}))
vi.mock("@/components/ui/datatable", () => ({
    DataTable: (p: { columns: unknown[]; data: Row[]; loading: boolean; numeration: boolean; rowAction?: (r: Row) => ReactNode; paginationProps: unknown }) => (
        <div data-table={`${p.columns.length}|${p.loading}|${p.numeration}|${JSON.stringify(p.paginationProps)}`}>
            {p.data.map((r) => <div key={String(r.id)} data-row={String(r.id)}>{p.rowAction?.(r)}</div>)}
            <span data-has-action={String(!!p.rowAction)} />
        </div>
    ),
}))

import PetrolStationDetail from "../detail"

const clean = (s: string) => s.replace(/id="[^"]*"|aria-[a-z]+="[^"]*"|for="[^"]*"/g, "")
const station = { id: 5, name: "AZS-1", address: "Toshkent" }
const flows = { total_pages: 3, results: [{ id: 11, action: 1 }, { id: 12, action: -1 }] }

beforeEach(() => {
    Object.assign(state, { order: [], params: { id: "5" }, search: {}, control: true, station, stationError: undefined, stats: { balance: 1 }, flows, loading: false,
        gets: [], opened: [], editCur: undefined, refetch: [], deleteProps: undefined })
    for (const f of [state.navigate, state.editOpen]) f.mockClear()
})
afterEach(cleanup)

describe("PetrolStationDetail (CLEAN-44 H19)", () => {
    it("asosiy holat: snapshot + hook/API tartibi", () => {
        state.search = { tab: "topups", from_date: "2026-11-01", to_date: "2026-11-30", cashflow_search: "q", page: 2, page_size: 50 }
        const { container } = render(<PetrolStationDetail />)
        expect(clean(container.innerHTML)).toMatchSnapshot()
        expect({ order: state.order, gets: state.gets }).toMatchSnapshot()
    })
    it("huquqsiz va yuklanmoqda holati", () => {
        state.control = false; state.station = undefined; state.stats = undefined; state.flows = undefined; state.loading = true
        const { container } = render(<PetrolStationDetail />)
        expect(clean(container.innerHTML)).toMatchSnapshot()
        expect({ order: state.order, gets: state.gets }).toMatchSnapshot()
    })
    it("topilmadi: 404 va id yo'q", () => {
        state.stationError = { response: { status: 404 } }
        const a = render(<PetrolStationDetail />)
        expect(clean(a.container.innerHTML)).toMatchSnapshot()
        expect(state.order).toMatchSnapshot()
        fireEvent.click(a.container.querySelector("button")!)
        expect(state.navigate).toHaveBeenCalledWith({ to: "/petrol-stations" })
        cleanup(); state.stationError = undefined; state.params = { id: "" }; state.order = []; state.gets = []
        const b = render(<PetrolStationDetail />)
        expect(clean(b.container.innerHTML)).toMatchSnapshot()
        expect({ order: state.order, gets: state.gets }).toMatchSnapshot()
    })
    it("handlerlar: orqaga, tab, qo'shish, tahrirlash, o'chirish", () => {
        const { container } = render(<PetrolStationDetail />)
        const q = (s: string) => container.querySelector(s)!
        fireEvent.click(container.querySelectorAll("button")[0]!)
        expect(state.navigate).toHaveBeenLastCalledWith({ to: "/petrol-stations" })
        fireEvent.click(q("[data-pick]"))
        const nav = state.navigate.mock.calls.at(-1)![0] as { search: (p: Row) => Row }
        expect(nav.search({ page: 4, from_date: "x" })).toEqual({ page: 1, from_date: "x", tab: "expenses" })
        const btns = Array.from(container.querySelectorAll("button")).filter((b) => b.textContent)
        btns.forEach((b) => fireEvent.click(b))
        expect(state.opened).toEqual(["petrol-expense", "petrol-top-up"])
        fireEvent.click(container.querySelectorAll("[data-edit]")[1]!)
        expect(state.editOpen).toHaveBeenCalledWith(flows.results[1])
        expect(state.deleteProps).toMatchObject({ id: undefined })
        state.opened = []
        fireEvent.click(container.querySelectorAll("[data-del]")[0]!)
        expect(state.opened).toEqual(["petrol-cash-flow-delete"])
        expect(clean(container.innerHTML)).toMatchSnapshot()
        ;(state.deleteProps as { onSuccessAction: () => void }).onSuccessAction()
        expect(state.refetch).toEqual([[true, false]])
    })
    it("tahrirlash modali sarlavhasi", () => {
        state.editCur = { action: -1 }
        const a = render(<PetrolStationDetail />)
        expect(a.container.innerHTML).toContain("settings.petrol.edit_expense")
        cleanup(); state.editCur = { action: 1 }
        const b = render(<PetrolStationDetail />)
        expect(b.container.innerHTML).toContain("settings.petrol.edit_prepayment")
    })
    it("tab parametrlari so'rovga ketadi", () => {
        for (const tab of ["all", "topups", "expenses", "zzz"]) {
            state.search = { tab }; state.gets = []
            render(<PetrolStationDetail />); cleanup()
            expect((state.gets[2]![1] as { params: Row }).params.action).toBe({ all: null, topups: 1, expenses: -1, zzz: null }[tab])
        }
    })
})
