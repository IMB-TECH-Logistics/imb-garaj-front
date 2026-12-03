// @vitest-environment jsdom
import { act, cleanup, fireEvent, render } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { VEHICLE_DOCUMENTS, VEHICLE_DOCUMENTS_TRUCKS } from "@/constants/api-endpoints"
import { useGlobalStore } from "@/store/global-store"

// CLEAN-44 (H17): DocumentsPage bo'linishidan oldingi xulqni qotiruvchi snapshot + handler testi.
// Saqlash/o'chirish so'rovlari bola modallarda (AddDocumentModal ... mock) — SUBMIT testi shu yerda emas; qotirilgani: store yozuvi va modal ochilishi.
type Cols = { hasControl: boolean; onEdit: (r: Record<string, unknown>) => void; onDelete: (r: Record<string, unknown>) => void }
const state = vi.hoisted(() => ({
    search: {} as Record<string, unknown>,
    control: false,
    alerts: undefined as unknown,
    drivers: undefined as unknown,
    trucks: undefined as unknown,
    loadingD: false,
    loadingT: false,
    getCalls: [] as unknown[][],
    open: [] as string[],
    navigate: vi.fn(),
    driverCols: undefined as Cols | undefined,
    vehicleCols: undefined as Cols | undefined,
    headProps: undefined as Record<string, unknown> | undefined,
}))

vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => ({ t: (k: string) => k }),
}))
vi.mock("@tanstack/react-router", () => ({ useSearch: () => state.search, useNavigate: () => state.navigate }))
vi.mock("@/constants/useUser", () => ({ useHasAction: () => state.control }))
vi.mock("@/hooks/use-document-alerts", () => ({ useDocumentAlerts: () => ({ data: state.alerts }) }))
vi.mock("@/hooks/useModal", () => ({ useModal: (key: string) => ({ openModal: () => state.open.push(key) }) }))
vi.mock("@/hooks/useGet", () => ({
    useGet: (url: string, o?: { enabled?: boolean }) => {
        state.getCalls.push([url, o])
        return url.endsWith("drivers") ? { data: state.drivers, isLoading: state.loadingD } : { data: state.trucks, isLoading: state.loadingT }
    },
}))
vi.mock("@/components/as-params/tabs", () => ({
    default: (p: { paramName: string; dontCleanOthers: boolean; className: string; options: { value: string; label: ReactNode }[] }) => (
        <div data-tabs={`${p.paramName}|${p.dontCleanOthers}|${p.className}`}>{p.options.map((o) => <span key={o.value} data-v={o.value}>{o.label}</span>)}</div>
    ),
}))
vi.mock("@/components/custom/delete-modal", () => ({ default: (p: Record<string, unknown>) => <div data-del>{JSON.stringify(p)}</div> }))
vi.mock("@/components/custom/modal", () => ({
    default: (p: { title: string; modalKey: string; size: string; children: ReactNode }) => (
        <div data-modal={`${p.modalKey}|${p.size}|${p.title}`}>{p.children}</div>
    ),
}))
vi.mock("../add-document", () => ({ default: () => <i>AddDocument</i> }))
vi.mock("../add-vehicle-documents", () => ({ default: () => <i>AddVehicleDocs</i> }))
vi.mock("../delete-vehicle-documents", () => ({ default: () => <i>DeleteVehicleDocs</i> }))
vi.mock("../../table-header", () => ({
    default: (p: Record<string, unknown> & { extraLeft: ReactNode; onAdd?: () => void }) => {
        state.headProps = p
        const { extraLeft, onAdd, ...rest } = p
        return <div data-th={JSON.stringify(rest)} data-hasadd={String(!!onAdd)}>{extraLeft}</div>
    },
}))
vi.mock("../documents-cols", () => ({
    useColumnsDriverDocuments: (hasControl: boolean, onEdit: Cols["onEdit"], onDelete: Cols["onDelete"]) => {
        state.driverCols = { hasControl, onEdit, onDelete }
        return [{ header: "driver-col" }]
    },
    useColumnsVehicleDocuments: (hasControl: boolean, onEdit: Cols["onEdit"], onDelete: Cols["onDelete"]) => {
        state.vehicleCols = { hasControl, onEdit, onDelete }
        return [{ header: "vehicle-col" }]
    },
}))
vi.mock("@/components/ui/datatable", () => ({
    DataTable: (p: { loading: boolean; columns: unknown; data?: unknown; manualSorting: boolean; numeration: boolean; paginationProps: unknown; head: ReactNode }) => (
        <div data-dt={`${p.loading}|${JSON.stringify(p.columns)}|${JSON.stringify(p.data)}|${p.manualSorting}|${p.numeration}|${JSON.stringify(p.paginationProps)}`}>{p.head}</div>
    ),
}))
vi.mock("@/components/ui/switch", () => ({
    Switch: (p: { id: string; checked: boolean; onCheckedChange: () => void; "aria-label": string }) => (
        <button data-switch={`${p.id}|${p.checked}|${p["aria-label"]}`} onClick={p.onCheckedChange} />
    ),
}))

import DocumentsPage from "../index"

const driverRow = { id: 4, full_name: "Ali Valiyev", documents: { driver_license: { id: 90, number: "AB123" } } }
const driverRowNoDoc = { id: 5, full_name: "Vali", documents: {} }
const truckRow = { id: 8, truck_number: "01A123BC", docs: [] }
const clean = (s: string) => s.replace(/id="[^"]*"|for="[^"]*"/g, "")
const dump = (c: HTMLElement) => clean(c.innerHTML)
const store = () => useGlobalStore.getState().dataMap

beforeEach(() => {
    Object.assign(state, {
        search: {}, control: false, alerts: undefined, drivers: undefined, trucks: undefined, loadingD: false, loadingT: false,
        getCalls: [], open: [], driverCols: undefined, vehicleCols: undefined, headProps: undefined,
    })
    state.navigate.mockClear()
    useGlobalStore.setState({ dataMap: {} })
})
afterEach(() => cleanup())

describe("DocumentsPage render", () => {
    it("haydovchilar: yuklanmoqda", () => { state.loadingD = true; expect(dump(render(<DocumentsPage />).container)).toMatchSnapshot() })
    it("haydovchilar, huquq yo'q, ogohlantirishlar bilan", () => {
        state.alerts = { drivers: 3, vehicles: 0 }; state.drivers = { results: [driverRow], count: 1, total_pages: 2 }
        state.search = { documents_search: "ali", page: 2, page_size: 10, ordering: "full_name" }
        const r = render(<DocumentsPage />)
        expect([dump(r.container), state.getCalls]).toMatchSnapshot()
    })
    it("haydovchilar, huquq bor, faqat muddati o'tganlar (doc_alert=1)", () => {
        state.control = true; state.search = { doc_alert: "1" }; state.drivers = { results: [], count: 0, total_pages: 1 }
        const r = render(<DocumentsPage />)
        expect([dump(r.container), state.getCalls]).toMatchSnapshot()
    })
    it("mashinalar, huquq bor", () => {
        state.control = true; state.search = { tab: "vehicles", doc_alert: 1 }; state.alerts = { drivers: 0, vehicles: 7 }
        state.trucks = { results: [truckRow], count: 1, total_pages: 1 }
        const r = render(<DocumentsPage />)
        expect([dump(r.container), state.getCalls]).toMatchSnapshot()
    })
    it("mashinalar, huquq yo'q (qo'shish yo'q), tab=boshqa -> haydovchilar", () => {
        state.search = { tab: "vehicles" }; state.trucks = { results: [], count: 0, total_pages: 1 }
        const a = dump(render(<DocumentsPage />).container)
        cleanup(); state.search = { tab: "xxx" }
        expect([a, dump(render(<DocumentsPage />).container)]).toMatchSnapshot()
    })
    it("modal sarlavhalari store ma'lumotiga qarab", () => {
        useGlobalStore.setState({ dataMap: {
            [VEHICLE_DOCUMENTS]: { id: 3, owner_name: "Ali", doc_type: "driver_license" },
            [VEHICLE_DOCUMENTS_TRUCKS]: { truck_number: "10B" },
        } })
        expect(dump(render(<DocumentsPage />).container)).toMatchSnapshot()
    })
})

describe("DocumentsPage xulq", () => {
    it("haydovchi hujjatini ochish va o'chirish: store + modal", () => {
        state.control = true; render(<DocumentsPage />)
        act(() => state.driverCols!.onEdit(driverRow))
        const afterEdit = JSON.stringify(store()[VEHICLE_DOCUMENTS])
        act(() => state.driverCols!.onDelete(driverRowNoDoc))
        expect([state.driverCols!.hasControl, afterEdit, JSON.stringify(store()[VEHICLE_DOCUMENTS]), state.open]).toMatchSnapshot()
    })
    it("mashina hujjatlari: qo'shish, tahrir, o'chirish", () => {
        state.control = true; state.search = { tab: "vehicles" }; render(<DocumentsPage />)
        useGlobalStore.setState({ dataMap: { [VEHICLE_DOCUMENTS_TRUCKS]: { stale: 1 } } })
        act(() => (state.headProps!.onAdd as () => void)())
        const afterAdd = JSON.stringify(store()[VEHICLE_DOCUMENTS_TRUCKS])
        act(() => state.vehicleCols!.onEdit(truckRow))
        const afterEdit = JSON.stringify(store()[VEHICLE_DOCUMENTS_TRUCKS])
        act(() => state.vehicleCols!.onDelete({ ...truckRow, id: 9 }))
        expect([afterAdd, afterEdit, JSON.stringify(store()[VEHICLE_DOCUMENTS_TRUCKS]), state.open]).toMatchSnapshot()
    })
    it("faqat muddati o'tganlar tugmasi: navigate parametrlari", () => {
        state.search = { tab: "vehicles", page: 3 }
        const { container } = render(<DocumentsPage />)
        fireEvent.click(container.querySelector("[data-switch]")!)
        const on = (state.navigate.mock.calls[0]![0] as { search: unknown }).search
        cleanup(); state.search = { tab: "vehicles", doc_alert: "1", page: 3 }
        const r = render(<DocumentsPage />)
        fireEvent.click(r.container.querySelector("[data-switch]")!)
        const off = (state.navigate.mock.calls[1]![0] as { search: unknown }).search
        expect([on, off]).toEqual([
            { tab: "vehicles", page: undefined, doc_alert: "1" },
            { tab: "vehicles", doc_alert: undefined, page: undefined },
        ])
    })
})
