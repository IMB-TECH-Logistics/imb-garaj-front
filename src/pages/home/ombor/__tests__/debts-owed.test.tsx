// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// CLEAN-44 (H21): OwedPart bo'linishidan oldingi xulqni qotiruvchi snapshot + handler testi.
// Pul yuboruvchi forma (PaymentForm) alohida fayl va mock; bu yerda faqat GET params, ustunlar, modal ochish va o'chirish yo'li.
type Row = Record<string, unknown>
const state = vi.hoisted(() => ({
    log: [] as string[],
    search: {} as Record<string, unknown>,
    control: true,
    gets: {} as Record<string, unknown>,
    loading: { debts: false, payments: false },
    getCalls: [] as unknown[][],
    opened: [] as string[],
    invalidate: vi.fn(),
    tables: [] as Array<{ onDelete?: ((r: { original: Row }) => void) | undefined }>,
}))

vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => { state.log.push("t"); return { t: (k: string, o?: Record<string, unknown>) => (o ? `${k}${JSON.stringify(o)}` : k) } },
}))
vi.mock("@tanstack/react-query", async (orig) => ({
    ...(await orig<typeof import("@tanstack/react-query")>()),
    useQueryClient: () => { state.log.push("qc"); return { id: "qc" } },
}))
vi.mock("@tanstack/react-router", () => ({ useSearch: () => { state.log.push("search"); return state.search } }))
vi.mock("@/constants/useUser", () => ({ useHasAction: (k: string) => { state.log.push(`action:${k}`); return state.control } }))
vi.mock("@/hooks/useModal", () => ({ useModal: (k: string) => { state.log.push(`modal:${k}`); return { openModal: () => state.opened.push(k) } } }))
vi.mock("@/hooks/useGet", () => ({
    useGet: (url: string, o: unknown) => {
        state.log.push(`get:${url}`); state.getCalls.push([url, o])
        return { data: state.gets[url], isLoading: url.endsWith("payments") ? state.loading.payments : state.loading.debts }
    },
}))
vi.mock("@/components/ui/datatable", () => ({
    DataTable: (p: { loading: boolean; columns: Array<{ id: string; header: string; cell: (a: { row: { original: Row } }) => ReactNode }>; data?: Row[]; height: string; className: string; numeration: boolean; paginationProps: unknown; head: ReactNode; onDelete?: (r: { original: Row }) => void }) => {
        state.tables.push({ onDelete: p.onDelete })
        return (
            <table data-loading={String(p.loading)} data-h={`${p.height}|${p.className}|${p.numeration}|${!!p.onDelete}`} data-pg={JSON.stringify(p.paginationProps)}>
                <caption>{p.head}</caption>
                <thead><tr>{p.columns.map((c) => <th key={c.id} data-col={c.id}>{c.header}</th>)}</tr></thead>
                <tbody>
                    {(p.data ?? []).map((r, i) => (
                        <tr key={i} data-row={String(r.id)}>
                            {p.columns.map((c) => <td key={c.id}>{c.cell({ row: { original: r } })}</td>)}
                            {p.onDelete && <td><button type="button" data-del={String(r.id)} onClick={() => p.onDelete?.({ original: r })}>x</button></td>}
                        </tr>
                    ))}
                </tbody>
            </table>
        )
    },
}))
vi.mock("@/components/custom/modal", () => ({
    default: (p: { modalKey: string; title: string; size?: string; children: ReactNode }) => <section data-modal={`${p.modalKey}|${p.title}|${p.size}`}>{p.children}</section>,
}))
vi.mock("@/components/custom/delete-modal", () => ({
    default: (p: { path: string; id?: number; name: string; modalKey: string; disableRefetch?: boolean; onSuccessAction: () => void }) => (
        <button type="button" data-delmodal={`${p.path}|${p.id}|${p.name}|${p.modalKey}|${p.disableRefetch}`} onClick={p.onSuccessAction}>ok</button>
    ),
}))
vi.mock("../debts-payment-form", () => ({
    PAYMENT_MODAL_KEY: "wh-pay",
    PAYMENT_DELETE_KEY: "wh-pay-del",
    invalidateWarehouse: (qc: unknown) => state.invalidate(qc),
    PaymentForm: (p: { debtor: { id: number } }) => <i data-pf={p.debtor.id} />,
}))

import { OwedPart, Summary, money } from "../debts-owed"

const debts = { count: 2, total_pages: 3, results: [
    { id: 1, name: "Ali", taken: "1000", paid: "400", balance: "600", last_payment_date: "2026-11-05" },
    { id: 2, name: "Vali", taken: "500", paid: "500", balance: "0", last_payment_date: null },
] }
const payments = { count: 1, total_pages: 1, results: [{ id: 8, tenant: 3, tenant_name: "Ali", date: "2026-11-05", amount: "400", comment: "" }, { id: 9, tenant: 4, tenant_name: null, date: "2026-11-06", amount: "5", comment: "izoh" }] }
const dump = (c: HTMLElement) => c.innerHTML.replace(/id="[^"]*"|aria-[a-z]+="[^"]*"|for="[^"]*"/g, "")

beforeEach(() => {
    Object.assign(state, {
        log: [], search: {}, control: true, loading: { debts: false, payments: false }, getCalls: [], opened: [], tables: [],
        gets: { "warehouse/debts": debts, "warehouse/debts/payments": payments },
    })
    state.invalidate.mockClear()
})
afterEach(cleanup)

describe("OwedPart (CLEAN-44 H21)", () => {
    it("snapshot: boshqaruv huquqi bilan", () => {
        expect(dump(render(<OwedPart />).container)).toMatchSnapshot()
    })
    it("snapshot: huquqsiz, yuklanmoqda, ma'lumotsiz", () => {
        state.control = false
        expect(dump(render(<OwedPart />).container)).toMatchSnapshot()
        cleanup(); state.control = true; state.gets = {}; state.loading = { debts: true, payments: true }
        expect(dump(render(<OwedPart />).container)).toMatchSnapshot()
    })
    it("snapshot: Summary va money", () => {
        expect(dump(render(<Summary taken="1000" paid="200" balance="800" />).container)).toMatchSnapshot()
        cleanup()
        expect(dump(render(<>{money("1500", "so'm")}{money(null, "so'm")}</>).container)).toMatchSnapshot()
    })
    it("hook va GET tartibi, params", () => {
        state.search = { page: 2, page_size: 20, ppage: 3, ppage_size: 5 }
        render(<OwedPart />)
        expect(state.log.slice(0, 7)).toEqual(["t", "search", "action:warehouse_control", "qc", "modal:wh-pay", "modal:wh-pay-del", "get:warehouse/debts"])
        expect(state.getCalls).toEqual([
            ["warehouse/debts", { params: { page: 2, page_size: 20 } }],
            ["warehouse/debts/payments", { params: { direction: "received", page: 3, page_size: 5 } }],
        ])
    })
    it("to'lovni qabul qilish: qarzdor tanlanadi, modal ochiladi, balans 0 bo'lsa tugma o'chiq", () => {
        const { container } = render(<OwedPart />)
        const btns = screen.getAllByText("wh.debt.accept_payment").map((e) => e.closest("button") as HTMLButtonElement)
        expect(btns.map((b) => b.disabled)).toEqual([false, true])
        expect(container.querySelector("[data-pf]")).toBeNull()
        fireEvent.click(btns[0] as HTMLElement)
        expect(state.opened).toEqual(["wh-pay"])
        expect(container.querySelector("[data-pf]")?.getAttribute("data-pf")).toBe("1")
        expect(dump(container)).toMatchSnapshot()
    })
    it("to'lovni o'chirish: onDelete -> modal ochiladi, nom/id; onSuccessAction -> invalidateWarehouse(qc)", () => {
        const { container } = render(<OwedPart />)
        expect(container.querySelector("[data-delmodal]")?.getAttribute("data-delmodal")).toMatchSnapshot()
        fireEvent.click(container.querySelector("[data-del='8']") as HTMLElement)
        expect(state.opened).toEqual(["wh-pay-del"])
        const m = container.querySelector("[data-delmodal]") as HTMLElement
        expect(m.getAttribute("data-delmodal")).toMatchSnapshot()
        fireEvent.click(m)
        expect(state.invalidate).toHaveBeenCalledWith({ id: "qc" })
    })
})
