// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// CLEAN-44 (H19): KassaTable bo'linishidan oldingi xulqni qotiruvchi snapshot + SUBMIT (act POST) + hook/so'rov tartibi testi.
type Row = Record<string, unknown>
type Col = { header: string; id?: string; accessorKey?: string; cell?: (c: { row: { original: Row } }) => ReactNode }
const state = vi.hoisted(() => ({
    search: {} as Record<string, unknown>,
    period: {} as Record<string, unknown>,
    cashier: false,
    vst: false,
    list: undefined as unknown,
    vehicles: undefined as unknown,
    categories: undefined as string[] | undefined,
    loading: false,
    loose: { rows: undefined as unknown, count: 0, hasMore: false, pendingCount: 0 as number | undefined },
    posting: false,
    order: [] as string[],
    getCalls: [] as unknown[][],
    looseCalls: [] as unknown[],
    postCalls: [] as unknown[][],
    navigate: vi.fn(),
    open: [] as string[],
    toast: vi.fn(),
    toastErr: vi.fn(),
}))

vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => ({ t: (k: string, o?: Record<string, unknown>) => (o ? `${k}:${JSON.stringify(o)}` : k) }),
}))
vi.mock("sonner", () => ({ toast: { success: (m: string) => state.toast(m), error: (m: string) => state.toastErr(m) } }))
vi.mock("@tanstack/react-router", () => ({
    useSearch: () => { state.order.push("search"); return state.search },
    useNavigate: () => { state.order.push("navigate"); return state.navigate },
}))
vi.mock("@/hooks/useModal", () => ({ useModal: (key: string) => { state.order.push("modal:" + key); return { openModal: () => state.open.push(key) } } }))
vi.mock("@/hooks/use-vst-finance", () => ({ useVstFinance: () => { state.order.push("vst"); return state.vst } }))
vi.mock("@/hooks/useGet", () => ({
    useGet: (url: string, o?: unknown) => {
        state.order.push("get:" + url); state.getCalls.push([url, o])
        if (url.endsWith("/categories")) return { data: state.categories, isLoading: false }
        return { data: url === "vehicles-list" || (o as { enabled?: boolean })?.enabled !== undefined ? state.vehicles : state.list, isLoading: state.loading }
    },
}))
vi.mock("../api", async (orig) => ({
    ...(await orig<typeof import("../api")>()),
    VEHICLES_LIST: "vehicles-list",
    useKassaRoles: () => { state.order.push("roles"); return { cashier: state.cashier } },
    usePeriod: () => { state.order.push("period"); return state.period },
    useLooseRequests: (o?: unknown) => { state.order.push("loose"); state.looseCalls.push(o); return o === undefined ? { pendingCount: state.loose.pendingCount } : state.loose },
    useKassaPost: () => { state.order.push("post"); return { mutate: (...a: unknown[]) => state.postCalls.push(a), isPending: state.posting } },
}))
vi.mock("../excel-modal", () => ({ EXCEL_MODAL: "kv2-excel", ExcelModal: () => <i data-excel /> }))
vi.mock("../close-detail-modal", () => ({
    DETAIL_MODAL: "kv2-detail",
    CloseDetailModal: (p: { row: unknown }) => <div data-detail>{JSON.stringify(p.row)}</div>,
}))
vi.mock("../kassa-row-action", () => ({
    KassaRowAction: (p: { row: { id: number }; cashier: boolean; isPending: boolean; act: (u: string, o: string) => void; openDetail: (r: unknown) => void }) => (
        <span data-ra={`${p.row.id}|${p.cashier}|${p.isPending}`}>
            <button data-act onClick={() => p.act("checkout/x/1/do", "OK!")}>act</button>
            <button data-od onClick={() => p.openDetail(p.row)}>od</button>
        </span>
    ),
}))
vi.mock("@/components/ui/combobox", () => ({
    Combobox: (p: { label: string; options: { id: unknown; name: string }[]; value: unknown; setValue: (v: unknown) => void }) => (
        <div data-combo={p.label} data-value={String(p.value)}>
            {p.options.map((o) => <button key={String(o.id)} data-opt={`${p.label}:${String(o.id)}`} onClick={() => p.setValue(o.id)}>{o.name}</button>)}
            <button data-clear={p.label} onClick={() => p.setValue(null)}>x</button>
        </div>
    ),
}))
vi.mock("@/components/ui/switch", () => ({
    Switch: (p: { checked: boolean; onCheckedChange: (v: boolean) => void }) => <button data-switch={String(p.checked)} onClick={() => p.onCheckedChange(!p.checked)} />,
}))
vi.mock("@/components/ui/datatable", () => ({
    DataTable: (p: {
        columns: Col[]; data?: Row[]; loading?: boolean; head: ReactNode; rowAction: (r: Row) => ReactNode; onRowClick: (r: Row) => void
        paginationProps: unknown; wrapperClassName: string; tableWrapperClassName: string; numeration: boolean
    }) => (
        <div data-loading={String(p.loading)} data-pg={JSON.stringify(p.paginationProps)} data-cls={`${p.wrapperClassName}|${p.tableWrapperClassName}|${p.numeration}`}>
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

import { KassaTable } from "../tables"

const tx = (o: Row = {}) => ({
    id: 1, amount: "250000", dir: "in", kind: "kirim", kind_label: "Kirim", expense_type: null, party: "Ali", driver: null, trip: null,
    comment: null, executor_name: "Kassir 1", created: "2026-12-01T09:00:00Z", balance: "1000000", edited_at: null, reversed: null,
    reversal_of: null, close: null, ...o,
})
const close = { id: 9, request: 5, net: "-120000", total: "0" }
const req = (o: Row = {}) => ({
    id: 21, kind: "avans", kind_label: "Avans", status: 10, status_display: "x", amount: "300000", expected_amount: null, driver: 3, driver_name: "Vali",
    trip: 4, vehicle: null, vehicle_number: null, plate: "01A123BC", expense_type: null, expense_type_label: null, warehouse: null, product: null,
    comment: "Izoh · Kimdan: Bosh", rejected_comment: null, creator_name: "Kassir 2", paid_by_name: null, paid_at: null, created: "2026-12-02T09:00:00Z",
    close: null, ...o,
})
const txs = [
    tx({ id: 1 }),
    tx({ id: 2, dir: "out", kind: "chiqim", kind_label: "Chiqim", expense_type: "yo'l", comment: "Soliq", category_name: "Boshqa", edited_at: "2026-12-01T10:00:00Z", amount: "5000" }),
    tx({ id: 3, dir: "out", kind: "avans", kind_label: "Avans", party: "Vali", trip: 4, plate: "01A123BC", req: req({ advance_source: { name: "Bosh kassa" } }), balance: null }),
    tx({ id: 4, dir: "out", kind: "yopish", close, reversed: { at: "2026-12-02", reason: "x", by: "u" }, balance: "-5000" }),
    tx({ id: 5, kind: "yopish", close: { ...close, id: 10, net: "70000" }, balance: "99" }),
    tx({ id: 6, kind: "income", comment: "Tushum", category_name: "Xizmat" }),
]
const clean = (s: string) => s.replace(/id="[^"]*"|aria-[a-z]+="[^"]*"|for="[^"]*"/g, "")
const dump = (c: HTMLElement) => clean(c.innerHTML)
const mount = (extra: Record<string, unknown> = {}) => {
    const fns = { onEdit: vi.fn(), onDelete: vi.fn(), onReverse: vi.fn(), onReject: vi.fn(), onPay: vi.fn() }
    const r = render(<KassaTable switcher={<b>SW</b>} actions={<u>ACT</u>} {...fns} {...(extra as object)} />)
    return { ...r, ...fns }
}

beforeEach(() => {
    Object.assign(state, {
        search: {}, period: {}, cashier: false, vst: false, list: undefined, vehicles: undefined, categories: undefined, loading: false, posting: false,
        loose: { rows: undefined, count: 0, hasMore: false, pendingCount: 0 }, order: [], getCalls: [], looseCalls: [], postCalls: [], open: [],
    })
    for (const f of [state.navigate, state.toast, state.toastErr]) f.mockClear()
})
afterEach(() => cleanup())

describe("KassaTable render", () => {
    it("yuklanmoqda", () => { state.loading = true; expect(dump(mount().container)).toMatchSnapshot() })
    it("bo'sh", () => { state.list = { results: [], total_pages: 1 }; expect(dump(mount().container)).toMatchSnapshot() })
    it("barcha qator turlari, oddiy", () => {
        state.list = { results: txs, total_pages: 3 }; state.search = { page: 2 }
        expect(dump(mount().container)).toMatchSnapshot()
    })
    it("vst: qoldiq ustuni + real tugmasi; kassir", () => {
        state.vst = true; state.cashier = true; state.period = { real: 1 }; state.list = { results: txs, total_pages: 1 }
        expect(dump(mount().container)).toMatchSnapshot()
    })
    it("kutilayotgan so'rovlar va «Yana» tugmasi", () => {
        state.list = { results: [txs[0]], total_pages: 1 }
        state.loose = { rows: [req(), req({ id: 22, kind: "garaj_xarajat", vehicle_number: "10B", trip: null, close: close }), req({ id: 23, kind: "qaytarish" })], count: 40, hasMore: true, pendingCount: 7 }
        expect(dump(mount().container)).toMatchSnapshot()
    })
    it("guruh: nishon, jami, filtrsiz; mashina bo'yicha combobox", () => {
        state.list = { results: txs, total_pages: 1, totals: { net: "123456" } }
        state.vehicles = { results: [{ id: 7, truck_number: "01A" }, { id: 8, truck_number: "02B" }] }
        const { container, onClearGroup } = { ...mount({ group: "out_garaj", groupLabel: "Garaj", onClearGroup: vi.fn() }), onClearGroup: undefined }
        expect(dump(container)).toMatchSnapshot()
        expect(onClearGroup).toBeUndefined()
    })
    it("yuborilmoqda", () => {
        state.posting = true; state.list = { results: [txs[0]], total_pages: 1 }
        expect(dump(mount().container)).toMatchSnapshot()
    })
})

describe("KassaTable so'rovlar va xulq", () => {
    it("hook/so'rov chaqiruv TARTIBI (birinchi render)", () => {
        state.list = { results: [txs[0]], total_pages: 1 }
        mount({ group: "in_kontragent:5" })
        expect(state.order.slice(0, 14)).toMatchSnapshot()
        expect(state.getCalls).toMatchSnapshot()
        expect(state.looseCalls).toMatchSnapshot()
    })
    it("so'rov parametrlari: guruh turlari", () => {
        for (const group of [undefined, "all", "out_garaj", "in_kontragent:5", "out:Soliq", "out_garaj:3"]) {
            state.getCalls = []; state.looseCalls = []
            const r = mount({ group }); r.unmount()
            expect([group, state.getCalls.map((c) => JSON.stringify(c)), state.looseCalls.map((c) => JSON.stringify(c))]).toMatchSnapshot()
        }
    })
    it("filtrlar: tur/yo'nalish -> parametrlar va erkin so'rovlar turlari", () => {
        state.list = { results: txs, total_pages: 1 }
        mount()
        fireEvent.click(document.querySelector('[data-opt=":avans"]')!)
        fireEvent.click(document.querySelector('[data-opt=":out"]')!)
        const last = state.getCalls.filter((c) => c[0] === "checkout/kassa-v2/transactions").pop()
        expect([JSON.stringify(last), JSON.stringify(state.looseCalls.at(-1))]).toMatchSnapshot()
    })
    it("kategoriya: borlari ro'yxatda, tanlansa ro'yxat va so'rovlarga ketadi, sahifa 1 ga, jami chiqadi", () => {
        state.list = { results: txs, total_pages: 1, totals: { net: "-777" } }
        state.categories = ["Ta'mirlash", "—"]
        const { container } = mount()
        const tx = () => JSON.stringify(state.getCalls.filter((c) => String(c[0]).endsWith("/transactions")).pop())
        expect(tx()).not.toContain("category_name")
        expect(container.textContent).not.toContain("fin.kv2.col_total:")
        expect(screen.getByText("fin.kv2.no_category")).toBeTruthy()
        fireEvent.click(document.querySelector('[data-opt="table.category:Ta\'mirlash"]')!)
        expect(tx()).toContain('"category_name":"Ta\'mirlash"')
        expect(JSON.stringify(state.looseCalls.at(-1))).toContain('"category":"Ta\'mirlash"')
        expect(state.navigate).toHaveBeenCalledTimes(1)
        expect(container.textContent).toContain("fin.kv2.col_total:")
        fireEvent.click(document.querySelector('[data-clear="table.category"]')!)
        expect(tx()).not.toContain("category_name")
    })
    it("kategoriya yo'q tanlovda filtr ko'rinmaydi", () => {
        state.list = { results: [], total_pages: 1 }
        state.categories = []
        mount({ group: "in_vst", groupLabel: "x" })
        expect(document.querySelector('[data-combo="table.category"]')).toBeNull()
    })
    it("«Yana» bosilganda sahifalar +1, filtr o'zgarsa 1 ga qaytadi", () => {
        state.list = { results: [], total_pages: 1 }
        state.loose = { rows: [req()], count: 100, hasMore: true, pendingCount: 1 }
        mount()
        fireEvent.click(screen.getByText(/fin\.kv2\.requests_more/))
        expect(JSON.stringify(state.looseCalls.at(-1))).toContain('"pages":2')
        fireEvent.click(document.querySelector('[data-opt=":in"]')!)
        expect(JSON.stringify(state.looseCalls.at(-1))).toContain('"pages":1')
    })
    it("SUBMIT: act -> POST url, tana {}, toast", () => {
        state.list = { results: [txs[0]], total_pages: 1 }
        mount()
        fireEvent.click(document.querySelector("[data-act]")!)
        const [url, body, opts] = state.postCalls[0] as [string, object, { onSuccess: () => void; onError: (e: unknown) => void }]
        expect([url, body]).toEqual(["checkout/x/1/do", {}])
        opts.onSuccess()
        expect(state.toast).toHaveBeenCalledWith("OK!")
        opts.onError({ response: { data: { detail: "Xato yuz berdi" } } })
        expect(state.toastErr.mock.calls).toMatchSnapshot()
    })
    it("qator va jami tugmasi: tafsilot modali", () => {
        state.list = { results: [txs[3], txs[0]], total_pages: 1 }
        const { container } = mount()
        fireEvent.click(container.querySelectorAll("tbody tr")[1]!)
        expect(state.open).toEqual([])
        fireEvent.click(container.querySelectorAll("tbody tr")[0]!)
        fireEvent.click(container.querySelector("td button[title='page.details']")!)
        fireEvent.click(document.querySelector("[data-od]")!)
        expect([state.open, container.querySelector("[data-detail]")!.textContent]).toMatchSnapshot()
    })
    it("Excel tugmasi, real tugmasi, nishon, mashina filtri", () => {
        state.vst = true; state.period = { real: 1 }
        state.list = { results: [], total_pages: 1, totals: { net: "5" } }
        state.vehicles = { results: [{ id: 7, truck_number: "01A" }] }
        const onClearGroup = vi.fn()
        mount({ group: "out_garaj", groupLabel: "Garaj", onClearGroup })
        fireEvent.click(screen.getByText("Excel"))
        fireEvent.click(screen.getByText("Garaj"))
        fireEvent.click(document.querySelector("[data-switch]")!)
        fireEvent.click(document.querySelector('[data-opt="table.vehicle:7"]')!)
        const nav = state.navigate.mock.calls[0]![0] as { search: (p: Record<string, unknown>) => unknown }
        expect([state.open, onClearGroup.mock.calls.length, nav.search({ a: 1 }), JSON.stringify(state.getCalls.filter((c) => c[0] === "checkout/kassa-v2/transactions").pop())]).toMatchSnapshot()
    })
    it("filtr/davr o'zgarsa sahifa tashlanadi (navigate), birinchi davr yozilsa yo'q", () => {
        state.list = { results: [txs[0]], total_pages: 1 }
        const el = () => <KassaTable switcher={null} actions={null} onEdit={vi.fn()} onDelete={vi.fn()} onReverse={vi.fn()} onReject={vi.fn()} onPay={vi.fn()} />
        const { rerender } = render(el())
        expect(state.navigate).not.toHaveBeenCalled()
        state.period = { from_date: "2026-11-01", to_date: "2026-11-30" }
        rerender(el())
        expect(state.navigate).not.toHaveBeenCalled()
        state.period = { from_date: "2026-10-01", to_date: "2026-10-31" }
        rerender(el())
        expect(state.navigate).toHaveBeenCalledTimes(1)
        const arg = state.navigate.mock.calls[0]![0] as { search: (p: Record<string, unknown>) => unknown }
        expect(arg.search({ page: 3, x: 1 })).toEqual({ page: undefined, x: 1 })
        act(() => { fireEvent.click(document.querySelector('[data-opt=":out"]') ?? document.body) })
    })
})
