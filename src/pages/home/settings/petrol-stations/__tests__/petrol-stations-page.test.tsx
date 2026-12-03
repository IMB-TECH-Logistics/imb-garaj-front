// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

type Props = Record<string, unknown>
const state = vi.hoisted(() => ({
    search: {} as Record<string, unknown>,
    user: { bank_enabled: false } as Record<string, unknown>,
    actions: true,
    item: undefined as unknown,
    gets: [] as unknown[],
    props: {} as Record<string, Props>,
    navigate: vi.fn(),
    setData: vi.fn(),
    openDelete: vi.fn(),
    openCreate: vi.fn(),
    toast: { warning: vi.fn() },
    axiosGet: vi.fn(),
    loading: false,
}))

vi.mock("react-i18next", async (orig) => ({ ...(await orig<object>()), useTranslation: () => ({ t: (k: string) => k }) }))
vi.mock("sonner", () => ({ toast: state.toast }))
vi.mock("@tanstack/react-router", () => ({
    useSearch: () => state.search,
    useNavigate: () => state.navigate,
}))
vi.mock("@/constants/useUser", () => ({
    useUser: () => ({ data: state.user }),
    useHasAction: () => state.actions,
}))
vi.mock("@/hooks/useModal", () => ({
    useModal: (k: string) => ({ openModal: k === "delete" ? state.openDelete : state.openCreate }),
}))
vi.mock("@/store/global-store", () => ({
    useGlobalStore: () => ({ getData: () => state.item, setData: state.setData }),
}))
vi.mock("@/services/axios-instance", () => ({ default: { get: state.axiosGet } }))
vi.mock("@/hooks/useGet", () => ({
    useGet: (key: string, opts: unknown) => {
        state.gets.push([key, opts])
        const count = { count: key.length, results: [{ id: 1 }], total_pages: 2 }
        return { data: key.endsWith("/stats") ? { s: 1 } : count, isLoading: state.loading }
    },
}))
const dump = (name: string, p: Props) => { state.props[name] = p; return <div data-c={name}>{JSON.stringify(p, (_k, v) => (typeof v === "function" ? "[fn]" : v))}</div> }
vi.mock("@/components/as-params/date-picker-range", () => ({ default: (p: Props) => dump("range", p) }))
vi.mock("@/components/as-params/tabs", () => ({
    default: (p: Props) => {
        state.props.tabs = p
        const opts = p.options as { value: string; label: ReactNode }[]
        return <div data-c="tabs">{p.paramName as string}{p.right as ReactNode}{opts.map((o) => <i key={o.value} data-v={o.value}>{o.label}</i>)}</div>
    },
}))
vi.mock("@/components/custom/delete-modal", () => ({ default: (p: Props) => dump("delete", p) }))
vi.mock("@/components/custom/modal", () => ({
    default: (p: Props) => { state.props.modal = p; return <div data-c="modal">{JSON.stringify({ ...p, children: undefined })}{p.children as ReactNode}</div> },
}))
vi.mock("@/components/ui/datatable", () => ({
    DataTable: (p: Props) => { state.props.table = p; return <div data-c="table">{JSON.stringify(p, (_k, v) => (typeof v === "function" ? "[fn]" : v === p.head ? undefined : v))}{p.head as ReactNode}</div> },
}))
vi.mock("../../table-header", () => ({
    default: (p: Props) => { state.props.header = p; return <div data-c="header">{JSON.stringify({ ...p, extraBeforeAdd: undefined })}{p.extraBeforeAdd as ReactNode}</div> },
}))
vi.mock("../add-petrol", () => ({ default: (p: Props) => dump("add", p) }))
vi.mock("../vehicle-fuel", () => ({ default: () => <div data-c="vehicle-fuel" />, VEHICLE_FUEL: "vehicle-fuel-key" }))
vi.mock("../report-popover", () => ({ PetrolReportPopover: (p: Props) => dump("report", p) }))
vi.mock("../petrol-stats", () => ({ PetrolStatsGrid: (p: Props) => dump("stats", p) }))
vi.mock("../cols", () => ({ usePetrolStationColumns: (f: string) => [{ fuel: f }] }))

import PetrolStationsPage from "../index"

const html = () => {
    const { container } = render(<PetrolStationsPage />)
    return container.innerHTML
}
beforeEach(() => { state.gets = []; state.props = {}; vi.clearAllMocks() })
afterEach(() => {
    cleanup(); state.search = {}; state.user = { bank_enabled: false }; state.actions = true
    state.item = undefined; state.loading = false
})

describe("PetrolStationsPage render", () => {
    it("metan (default)", () => { expect(html()).toMatchSnapshot(); expect(state.gets).toMatchSnapshot() })
    it("dizel + filtrlar", () => {
        state.search = { fuel: "diesel", petrol_search: "x", page: 2, page_size: 20, ordering: "-id", from_date: "a", to_date: "b" }
        expect(html()).toMatchSnapshot(); expect(state.gets).toMatchSnapshot()
    })
    it("naqd, huquqsiz, yuklanmoqda", () => {
        state.search = { fuel: "cash" }; state.actions = false; state.loading = true
        expect(html()).toMatchSnapshot(); expect(state.gets).toMatchSnapshot()
    })
    it("bank yoqilgan", () => {
        state.search = { fuel: "bank" }; state.user = { bank_enabled: true }
        expect(html()).toMatchSnapshot(); expect(state.gets).toMatchSnapshot()
    })
    it("bank yoqilmagan -> metan", () => { state.search = { fuel: "bank" }; expect(html()).toMatchSnapshot() })
    it("mashinalar tabi", () => { state.search = { fuel: "vehicles" }; expect(html()).toMatchSnapshot() })
    it("tahrirlash elementi bilan", () => {
        state.item = { id: 7 }
        expect(html()).toMatchSnapshot()
    })
})

describe("PetrolStationsPage handlers", () => {
    it("edit/delete/rowClick", () => {
        html()
        const t = state.props.table as { onEdit: (r: unknown) => void; onDelete: (r: unknown) => void; onRowClick: (r: unknown) => void }
        t.onEdit({ original: { id: 1 } })
        t.onDelete({ original: { id: 2 } })
        t.onDelete({ original: { id: 3, is_cash: true } })
        t.onRowClick({ id: 9 })
        expect([state.setData.mock.calls, state.openCreate.mock.calls.length, state.openDelete.mock.calls.length, state.toast.warning.mock.calls, state.navigate.mock.calls]).toMatchSnapshot()
    })
    it("hisobot: kelajak oy", async () => {
        html()
        let r = state.props.report as { onSelect: (m: number) => Promise<void>; setYear: (y: number) => void }
        await act(async () => { r.setYear(2999) })
        r = state.props.report as typeof r
        await act(async () => { await r.onSelect(0) })
        expect(state.axiosGet).not.toHaveBeenCalled()
        expect(state.toast.warning.mock.calls).toEqual([["page.no_data_period"]])
    })
    it("hisobot: yuklash", async () => {
        const createObjectURL = vi.fn(() => "blob:u"); const revoke = vi.fn()
        Object.assign(window.URL, { createObjectURL, revokeObjectURL: revoke })
        const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {})
        state.axiosGet.mockResolvedValue({ data: "xx" })
        html()
        let r = state.props.report as { onSelect: (m: number) => Promise<void>; setYear: (y: number) => void }
        await act(async () => { r.setYear(2020) })
        r = state.props.report as typeof r
        await act(async () => { await r.onSelect(0) })
        expect(state.axiosGet.mock.calls).toMatchSnapshot()
        expect(click).toHaveBeenCalledTimes(1)
        expect(revoke).toHaveBeenCalledWith("blob:u")
        expect(JSON.stringify(state.props.report, (_k, v) => (typeof v === "function" ? "[fn]" : v))).toMatchSnapshot()
        click.mockRestore()
    })
})
