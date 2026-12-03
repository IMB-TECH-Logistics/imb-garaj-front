// @vitest-environment jsdom
import { cleanup, fireEvent, render } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"

const state: { get: { data: unknown; isLoading: boolean }; search: Record<string, unknown>; control: boolean } = {
    get: { data: undefined, isLoading: true },
    search: {},
    control: true,
}
const navigate = vi.fn()
const modalOpen = vi.fn()

vi.mock("@/hooks/useGet", () => ({ useGet: () => state.get }))
vi.mock("@/hooks/useModal", () => ({ useModal: (k: string) => ({ openModal: () => modalOpen(k) }) }))
vi.mock("@/constants/useUser", () => ({ useHasAction: () => state.control }))
vi.mock("@tanstack/react-router", () => ({
    useSearch: () => state.search,
    useNavigate: () => navigate,
}))
vi.mock("react-i18next", async (orig) => ({
    ...(await orig<object>()),
    useTranslation: () => ({ t: (k: string, o?: Record<string, unknown>) => (o ? `${k}:${JSON.stringify(o)}` : k) }),
}))
vi.mock("../cols", async (orig) => ({ ...(await orig<object>()), useSalaryColumns: () => [{ id: "c1" }] }))
vi.mock("../bulk-salary-modal", () => ({ default: (p: { selected: unknown[] }) => <i>bulk:{p.selected.length}</i> }))
vi.mock("../cities-modal", () => ({ default: (p: { canEdit: boolean }) => <i>cities:{String(p.canEdit)}</i> }))
vi.mock("../edit-salary-modal", () => ({ default: (p: { title: string }) => <i>edit:{p.title}</i> }))
vi.mock("../prastoy-card", () => ({
    default: (p: { amount: unknown; validFrom: unknown; canEdit: boolean }) => <i>prastoy:{JSON.stringify(p)}</i>,
}))
vi.mock("../../table-header", () => ({
    default: (p: { count: number; extraTitle: ReactNode; extraRight: ReactNode }) => (
        <div data-h={p.count}>
            {p.extraTitle}
            {p.extraRight}
        </div>
    ),
}))
vi.mock("@/components/as-params/input", () => ({ default: () => <input data-p="s" /> }))
vi.mock("@/components/custom/modal", () => ({
    default: (p: { title: string; modalKey: string; children: ReactNode }) => (
        <section data-m={p.modalKey} title={p.title}>
            {p.children}
        </section>
    ),
}))
vi.mock("@/components/ui/combobox", () => ({
    Combobox: (p: { value: unknown; options?: unknown[]; setValue: (v: unknown) => void }) => (
        <button data-c={String(p.value)} data-n={p.options?.length} onClick={() => p.setValue("2")}>
            combo
        </button>
    ),
}))
vi.mock("@/components/ui/datatable", () => ({
    DataTable: (p: {
        loading: boolean
        data: { id: string }[]
        head: ReactNode
        selecteds_row: boolean
        onEdit?: (r: { original: unknown }) => void
        onSelectedRowsChange: (r: unknown[]) => void
        clearSelectionTrigger: number
    }) => (
        <div data-l={String(p.loading)} data-s={String(p.selecteds_row)} data-t={p.clearSelectionTrigger}>
            {p.head}
            <ul>
                {p.data.map((r) => (
                    <li key={r.id}>{r.id}</li>
                ))}
            </ul>
            <button data-a="sel" onClick={() => p.onSelectedRowsChange(p.data.slice(0, 2))} />
            <button data-a="edit" onClick={() => p.onEdit?.({ original: p.data[0] })} />
        </div>
    ),
}))

import DriverSalariesPage from "../index"

const mk = (key: string, f: number, t: number, extra: object = {}) => ({
    key,
    from_region: f,
    to_region: t,
    from_region_name: `F${f}`,
    to_region_name: `T${t}`,
    amount: 10,
    unpriced_count: 0,
    ...extra,
})
const data = {
    viloyats: [
        { id: 1, name: "Toshkent" },
        { id: 2, name: "Samarqand" },
    ],
    cities: [{ id: 3, name: "Chirchiq", viloyat: 1 }],
    results: [
        mk("a", 1, 2),
        mk("b", 2, 2, { unpriced_count: 2 }),
        mk("c", 3, 2, { amount: null }),
        mk("d", 1, 1),
    ],
    prastoy_daily_amount: 5,
    prastoy_valid_from: "2026-01-01",
}

beforeAll(() => {
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} })
})
afterEach(() => {
    cleanup()
    navigate.mockClear()
    modalOpen.mockClear()
})
const set = (d: unknown, isLoading = false, search: Record<string, unknown> = {}, control = true) => {
    state.get = { data: d, isLoading }
    state.search = search
    state.control = control
}

describe("DriverSalariesPage render snapshot", () => {
    it("yuklanish", () => {
        set(undefined, true)
        expect(render(<DriverSalariesPage />).container.innerHTML).toMatchSnapshot()
    })
    it("bo'sh", () => {
        set({ viloyats: [], cities: [], results: [] })
        expect(render(<DriverSalariesPage />).container.innerHTML).toMatchSnapshot()
    })
    it("ma'lumot bilan", () => {
        set(data)
        expect(render(<DriverSalariesPage />).container.innerHTML).toMatchSnapshot()
    })
    it("filtrlar: viloyat + narxsiz + qidiruv", () => {
        set(data, false, { sf_viloyat: 1, sf_unpriced: "1", salary_search: " F " })
        expect(render(<DriverSalariesPage />).container.innerHTML).toMatchSnapshot()
    })
    it("viloyat filtri (shahar orqali)", () => {
        set(data, false, { sf_viloyat: "1" })
        expect(render(<DriverSalariesPage />).container.innerHTML).toMatchSnapshot()
    })
    it("nazoratsiz", () => {
        set(data, false, {}, false)
        expect(render(<DriverSalariesPage />).container.innerHTML).toMatchSnapshot()
    })
    it("tanlash, tahrirlash, viloyat/switch/modal tugmalari", () => {
        set(data)
        const r = render(<DriverSalariesPage />)
        fireEvent.click(r.container.querySelector("[data-a=sel]")!)
        fireEvent.click(r.container.querySelector("[data-a=edit]")!)
        fireEvent.click(r.getByText("combo"))
        fireEvent.click(r.getByRole("switch"))
        fireEvent.click(r.getByText("actions.give_salary_btn", { selector: "button" }))
        fireEvent.click(r.getByText("page.vt_cities_btn", { exact: false, selector: "button" }))
        expect(modalOpen.mock.calls).toMatchSnapshot()
        expect(navigate.mock.calls.length).toBe(2)
        expect(navigate.mock.calls.map((c) => [c[0].search({ x: 1 })])).toMatchSnapshot()
        expect(r.container.innerHTML).toMatchSnapshot()
    })
})
