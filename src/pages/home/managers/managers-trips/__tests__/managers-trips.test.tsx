// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// CLEAN-44 (H19): ManagersTrips bo'linishidan oldingi xulqni qotiruvchi snapshot + handler testi.
// Pul/forma yuborish yo'q (faqat GET) — SUBMIT shart emas; GET so'rovlar ketma-ketligi va hook tartibi qotirilgan.
type Row = Record<string, unknown>
const state = vi.hoisted(() => ({
    search: {} as Record<string, unknown>,
    params: {} as Record<string, unknown>,
    control: true,
    gets: {} as Record<string, unknown>,
    getErr: {} as Record<string, unknown>,
    loading: false,
    isError: false,
    isErrorObj: undefined as unknown,
    events: [] as string[],
    getCalls: [] as unknown[][],
    navigate: vi.fn(),
    setData: vi.fn(),
    clearKey: vi.fn(),
    store: {} as Record<string, unknown>,
    modalOpen: [] as string[],
    cols: undefined as undefined | { onMoliya: (r: Row) => void; onEdit: (r: Row) => void; onDelete: (r: Row) => void },
    tabChange: undefined as undefined | ((t: "info" | "kassa") => void),
}))

vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => { state.events.push("t"); return { t: (k: string) => k } },
}))
vi.mock("@tanstack/react-router", () => ({
    useSearch: () => { state.events.push("search"); return state.search },
    useNavigate: () => { state.events.push("navigate"); return state.navigate },
    useParams: () => { state.events.push("params"); return state.params },
}))
vi.mock("@/constants/useUser", () => ({ useHasAction: (k: string) => { state.events.push(`action:${k}`); return state.control } }))
vi.mock("@/hooks/useModal", () => ({
    useModal: (k: string) => { state.events.push(`modal:${k}`); return { openModal: () => state.modalOpen.push(k) } },
}))
vi.mock("@/store/global-store", () => ({
    useGlobalStore: () => {
        state.events.push("store")
        return { setData: state.setData, clearKey: state.clearKey, getData: (k: string) => state.store[k] }
    },
}))
vi.mock("@/hooks/useGet", () => ({
    useGet: (url: string, o?: Record<string, unknown>) => {
        state.events.push(`get:${url}`); state.getCalls.push([url, o])
        const isTrips = url === "manager/trips"
        return {
            data: state.gets[url],
            isLoading: isTrips ? state.loading : false,
            isError: isTrips ? state.isError : false,
            error: isTrips ? state.isErrorObj : undefined,
            ...(url.startsWith("vehicles/") ? { error: state.getErr[url] } : {}),
        }
    },
}))
vi.mock("../cols", () => ({
    useColumnsManagersTrips: (o: never) => { state.events.push("cols"); state.cols = o; return [{ header: "C1" }] },
}))
vi.mock("@/components/ui/datatable", () => ({
    DataTable: (p: { loading: boolean; data?: Row[]; columns: unknown; paginationProps: unknown; head: ReactNode; onRowClick: (r: Row) => void; numeration: boolean; manualSorting: boolean }) => (
        <div data-loading={String(p.loading)} data-pg={JSON.stringify(p.paginationProps)} data-flags={`${p.numeration}|${p.manualSorting}`} data-cols={JSON.stringify(p.columns)}>
            <div data-head>{p.head}</div>
            {(p.data ?? []).map((r) => <button type="button" key={String(r.id)} data-row onClick={() => p.onRowClick(r)}>{String(r.id)}</button>)}
        </div>
    ),
}))
vi.mock("@/components/header/breadcrumbs", () => ({
    InlineBreadcrumb: (p: { counts: unknown; trailing: ReactNode }) => <div data-bc={JSON.stringify(p.counts)}>{p.trailing}</div>,
}))
vi.mock("@/components/as-params/date-picker-range", () => ({ default: (p: { from: string; to: string }) => <i data-range={`${p.from}|${p.to}`} /> }))
vi.mock("@/components/custom/modal", () => ({
    default: (p: { modalKey: string; title: string; size?: string; children: ReactNode }) => <section data-modal={`${p.modalKey}|${p.title}|${p.size}`}>{p.children}</section>,
}))
vi.mock("@/components/custom/delete-modal", () => ({
    default: (p: { path: string; id?: number; modalKey: string }) => <b data-del={`${p.path}|${p.id}|${p.modalKey}`} />,
}))
vi.mock("../create", () => ({ default: () => <i data-create /> }))
vi.mock("../create-expenses", () => ({ default: (p: { expenses: unknown }) => <i data-exp={JSON.stringify(p.expenses)} /> }))
vi.mock("../finished", () => ({
    default: (p: { tab: string; onTabChange: (t: "info" | "kassa") => void }) => { state.tabChange = p.onTabChange; return <i data-fin={p.tab} /> },
}))
vi.mock("../kirim-xarajat-modal", () => ({ default: () => <i data-kirim /> }))
vi.mock("../vehicle-alert-settings", () => ({ default: () => <i data-alert />, VEHICLE_ALERT_SETTINGS_MODAL: "vehicle-alert-settings" }))

import ManagersTrips from "../index"

const trips = { count: 2, total_pages: 1, results: [
    { id: 5, vehicle_number: "01A", driver_name: "Ali", end: "2026-11-01" },
    { id: 6, vehicle_number: "01A", driver_name: "Vali", end: null },
] }
const dump = (c: HTMLElement) => c.innerHTML.replace(/id="[^"]*"|aria-[a-z]+="[^"]*"|for="[^"]*"/g, "")
const mount = () => render(<ManagersTrips />)

beforeEach(() => {
    Object.assign(state, {
        search: {}, params: { id: "3" }, control: true, loading: false, isError: false, isErrorObj: undefined,
        gets: { "manager/trips": trips, "manager/vehicles": { count: 9, results: [] }, "vehicles/3": { truck_number: "01X777" } },
        getErr: {}, events: [], getCalls: [], store: {}, modalOpen: [], cols: undefined, tabChange: undefined,
    })
    for (const f of [state.navigate, state.setData, state.clearKey]) f.mockClear()
})
afterEach(cleanup)

describe("ManagersTrips (CLEAN-44 H19)", () => {
    it("snapshot: oddiy ro'yxat", () => {
        const { container } = mount()
        expect(dump(container)).toMatchSnapshot()
    })
    it("snapshot: ?name, sana filtri, moliya ochiq, tahrirlash", () => {
        state.search = { name: "Mashina 1", from_date: "2026-11-01", to_date: "2026-11-30", moliya_trip_id: "5", page: 2, page_size: 20, ordering: "-id" }
        state.store = { "manager/trips": { id: 5 } }
        const { container } = mount()
        expect(dump(container)).toMatchSnapshot()
    })
    it("snapshot: xato 404 / driver_id / nazoratsiz", () => {
        state.control = false; state.isError = true; state.isErrorObj = { response: { status: 404 } }
        state.search = { driver_id: "7" }
        state.getErr = { "vehicles/3": { response: { status: 404 } } }
        state.gets["vehicles/3"] = undefined
        const { container } = mount()
        expect(dump(container)).toMatchSnapshot()
    })
    it("hook va GET so'rovlar tartibi (sahifa ochilganda)", () => {
        state.search = { from_date: "2026-11-01", page: 2, page_size: 20, ordering: "-id" }
        state.store = { "expense-id": { id: 8 } }
        mount()
        expect(state.events).toEqual([
            "t", "search", "store", "modal:manager/trips", "modal:manager/trips-finished", "modal:manager/expense",
            "modal:vehicle-alert-settings", "modal:manager/trips-delete", "action:manager_vehicles_control",
            "navigate", "params", "search", "get:vehicles/3", "search", "get:manager/trips", "get:manager/vehicles", "get:manager/cashflow", "cols",
        ])
        expect(state.getCalls).toEqual([
            ["vehicles/3", { enabled: true, options: { retry: false } }],
            ["manager/trips", { options: { retry: false, refetchOnMount: "always" }, params: { vehicle: "3", from_date: "2026-11-01", page_size: 20, page: 2, ordering: "-id" } }],
            ["manager/vehicles", { params: { page_size: 1 } }],
            ["manager/cashflow", { params: { trip: 8, page_size: 20, page: 2 }, enabled: true }],
        ])
    })
    it("driver_id bo'lsa vehicle emas driver_id yuboriladi", () => {
        state.search = { driver_id: "7" }
        mount()
        expect((state.getCalls[1]![1] as { params: unknown }).params).toEqual({ driver_id: "7", page_size: undefined, page: undefined, ordering: undefined })
    })
    it("qator bosilsa navigate + store", () => {
        mount()
        fireEvent.click(screen.getByText("5"))
        expect(state.setData).toHaveBeenCalledWith("manager-trips", trips.results[0])
        expect(state.setData).toHaveBeenCalledWith("manager-trips-vehicle-id", "3")
        expect(state.navigate).toHaveBeenCalledWith({ to: "/manager-trips/manager-reys/$id", params: { id: "5" }, search: { name: "01A - Ali" } })
    })
    it("boshlash / tahrirlash / o'chirish / moliya handlerlari", () => {
        state.gets["manager/trips"] = { ...trips, results: [trips.results[0]] }
        mount()
        fireEvent.click(screen.getByText("actions.start"))
        expect(state.clearKey).toHaveBeenCalledWith("manager/trips")
        expect(state.modalOpen).toEqual(["manager/trips"])
        act(() => state.cols!.onEdit({ id: 5 }))
        expect(state.setData).toHaveBeenCalledWith("manager/trips", { id: 5 })
        act(() => state.cols!.onDelete({ id: 6 }))
        expect(state.modalOpen).toEqual(["manager/trips", "manager/trips", "manager/trips-delete"])
        act(() => state.cols!.onMoliya({ id: 6 }))
        expect(state.setData).toHaveBeenCalledWith("manager/trips-moliya", { id: 6 })
        const upd = state.navigate.mock.calls[0]![0].search as (p: Row) => Row
        expect(upd({ a: 1 })).toEqual({ a: 1, moliya_trip_id: 6 })
    })
    it("moliya yopilganda moliya_trip_id search'dan olib tashlanadi", () => {
        state.search = { moliya_trip_id: "5", x: "1" }
        const { container } = mount()
        fireEvent.click(container.querySelector(".fixed.inset-0")!)
        const upd = state.navigate.mock.calls[0]![0].search as (p: Row) => Row
        expect(upd({ moliya_trip_id: "5", x: "1" })).toEqual({ x: "1" })
        fireEvent.click(screen.getByLabelText("actions.close"))
        expect(state.navigate).toHaveBeenCalledTimes(2)
    })
    it("tugatish oynasi tab o'zgarsa o'lcham o'zgaradi", () => {
        const { container } = mount()
        expect(container.querySelector('[data-modal^="manager/trips-finished"]')!.getAttribute("data-modal")).toBe("manager/trips-finished|actions.finish|max-w-lg")
        act(() => state.tabChange!("kassa"))
        expect(container.querySelector('[data-modal^="manager/trips-finished"]')!.getAttribute("data-modal")).toBe("manager/trips-finished|actions.finish|max-w-4xl")
    })
    it("?create_trip: modal ochiladi (driver preset), param tozalanadi", () => {
        state.search = { create_trip: "1", driver: "4" }
        state.gets["manager/trips"] = { ...trips, results: [trips.results[0]] }
        mount()
        expect(state.setData).toHaveBeenCalledWith("manager/trips", { driver: 4 })
        expect(state.modalOpen).toEqual(["manager/trips"])
        const arg = state.navigate.mock.calls[0]![0]
        expect(arg.replace).toBe(true)
        expect(arg.search({ create_trip: "1", driver: "4", q: 1 })).toEqual({ q: 1 })
    })
    it("?create_trip: davom etayotgan reys bo'lsa modal ochilmaydi; presetsiz clearKey", () => {
        state.search = { create_trip: "1" }
        mount()
        expect(state.clearKey).not.toHaveBeenCalled()
        expect(state.modalOpen).toEqual([])
        cleanup(); state.navigate.mockClear()
        state.gets["manager/trips"] = { ...trips, results: [trips.results[0]] }
        mount()
        expect(state.clearKey).toHaveBeenCalledWith("manager/trips")
        expect(state.modalOpen).toEqual(["manager/trips"])
    })
    it("?create_trip: yuklanayotganda hech narsa qilmaydi", () => {
        state.search = { create_trip: "1" }; state.loading = true
        mount()
        expect(state.navigate).not.toHaveBeenCalled()
    })
})
