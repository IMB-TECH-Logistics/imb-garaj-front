// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// CLEAN-44 (H17): VstPaymentRequests bo'linishidan oldingi xulqni qotiruvchi snapshot + SUBMIT (to'lov) testi.
type Row = Record<string, unknown>
type Col = { header: string; accessorKey: string; cell?: (c: { row: { original: Row } }) => ReactNode }
const state = vi.hoisted(() => ({
    search: {} as Record<string, unknown>,
    profile: undefined as Record<string, unknown> | undefined,
    hasControl: false,
    payers: undefined as unknown,
    list: undefined as unknown,
    loading: false,
    paying: false,
    getCalls: [] as unknown[][],
    postCalls: [] as unknown[][],
    postOpts: undefined as { onSuccess: () => void; meta: unknown } | undefined,
    open: [] as string[],
    invalidate: vi.fn(),
    toast: vi.fn(),
    formError: vi.fn(),
}))

vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => ({ t: (k: string) => k }),
}))
vi.mock("@tanstack/react-query", () => ({ useQueryClient: () => ({ invalidateQueries: state.invalidate }) }))
vi.mock("@tanstack/react-router", () => ({ useSearch: () => state.search }))
vi.mock("sonner", () => ({ toast: { success: (m: string) => state.toast(m) } }))
vi.mock("@/lib/show-form-errors", () => ({ handleFormError: (e: unknown) => state.formError(e) }))
vi.mock("@/constants/useUser", () => ({
    useUser: () => ({ data: state.profile }),
    useHasAction: () => state.hasControl,
}))
vi.mock("@/hooks/useModal", () => ({
    useModal: (key: string) => ({ openModal: () => state.open.push(key) }),
}))
vi.mock("@/hooks/usePost", () => ({
    usePost: (o: { onSuccess: () => void; meta: unknown }) => {
        state.postOpts = o
        return { mutate: (...a: unknown[]) => state.postCalls.push(a), isPending: state.paying }
    },
}))
vi.mock("@/hooks/useGet", () => ({
    useGet: (url: string, o?: unknown) => {
        state.getCalls.push([url, o])
        if (url.endsWith("/payers")) return { data: state.payers }
        return { data: state.list, isLoading: state.loading }
    },
}))
vi.mock("@/components/as-params/combobox", () => ({
    ParamCombobox: (p: { paramName: string; label: string; options: unknown }) => (
        <i data-p={p.paramName}>{p.label}:{JSON.stringify(p.options)}</i>
    ),
}))
vi.mock("@/components/as-params/date-picker-range", () => ({ default: (p: { from: string; to: string }) => <i>range {p.from} {p.to}</i> }))
vi.mock("@/components/as-params/input", () => ({ default: (p: { searchKey: string }) => <i>input {p.searchKey}</i> }))
vi.mock("@/components/custom/modal", () => ({
    default: (p: { modalKey: string; title: string; size: string; children: ReactNode }) => (
        <div data-modal={p.modalKey} data-title={p.title} data-size={p.size}>{p.children}</div>
    ),
}))
vi.mock("@/components/custom/delete-modal", () => ({
    default: (p: Record<string, unknown>) => <div data-delete>{JSON.stringify(p)}</div>,
}))
vi.mock("../../decision-reject-modal", () => ({
    default: (p: Record<string, unknown>) => <div data-reject>{JSON.stringify(p)}</div>,
}))
vi.mock("@/components/ui/datatable", () => ({
    DataTable: (p: {
        columns: Col[]; data?: Row[]; loading?: boolean; head: ReactNode; rowAction: (r: Row) => ReactNode
        paginationProps: unknown; wrapperClassName: string; tableWrapperClassName: string; numeration: boolean
    }) => (
        <div data-loading={String(p.loading)} data-pg={JSON.stringify(p.paginationProps)} data-cls={`${p.wrapperClassName}|${p.tableWrapperClassName}|${p.numeration}`}>
            <div data-head>{p.head}</div>
            <table>
                <thead><tr>{p.columns.map((c) => <th key={c.accessorKey}>{c.header}</th>)}</tr></thead>
                <tbody>
                    {(p.data ?? []).map((r) => (
                        <tr key={String(r.id)}>
                            {p.columns.map((c) => <td key={c.accessorKey}>{c.cell ? c.cell({ row: { original: r } }) : String(r[c.accessorKey])}</td>)}
                            <td data-actions>{p.rowAction(r)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    ),
}))

import VstPaymentRequests from "../payment-requests"

const base = {
    recipient_type: 1, driver_name: "Ali Valiyev", category_name: null, vehicle_number: null, amount: "150000", comment: "avans",
    payer_type: 1, payer: null, payer_name: null, creator: 5, creator_name: "Bek", status: 10, paid_at: null, rejected_comment: null,
    created: "2026-12-01T09:30:00Z",
}
const rows = [
    { ...base, id: 1 },
    { ...base, id: 2, recipient_type: 2, driver_name: null, category_name: "Moy", vehicle_number: "01A123BC", payer_type: 2, payer: 8, payer_name: "Kassir", status: 20, paid_at: "2026-12-02T10:00:00Z", comment: null, creator_name: null },
    { ...base, id: 3, status: -10, rejected_comment: "Pul yo'q" },
    { ...base, id: 4, status: -20, recipient_type: 2, category_name: "Yoqilg'i" },
]
const clean = (s: string) => s.replace(/id="[^"]*"|aria-[a-z]+="[^"]*"|for="[^"]*"/g, "")
const mount = (switcher: ReactNode = <b>SW</b>) => render(<VstPaymentRequests switcher={switcher} />)
const dump = (c: HTMLElement) => clean(c.innerHTML)

beforeEach(() => {
    Object.assign(state, {
        search: {}, profile: undefined, hasControl: false, payers: undefined, list: undefined, loading: false, paying: false,
        getCalls: [], postCalls: [], postOpts: undefined, open: [],
    })
    state.invalidate.mockClear(); state.toast.mockClear(); state.formError.mockClear()
})
afterEach(() => cleanup())

describe("VstPaymentRequests render", () => {
    it("yuklanmoqda", () => { state.loading = true; expect(dump(mount().container)).toMatchSnapshot() })
    it("bo'sh", () => { state.list = { results: [], count: 0, total_pages: 1 }; expect(dump(mount().container)).toMatchSnapshot() })
    it("superuser: barcha qatorlar va tugmalar", () => {
        state.profile = { id: 1, is_superuser: true }; state.payers = [{ id: 8, name: "Kassir" }]
        state.list = { results: rows, count: 4321, total_pages: 3 }
        state.search = { page: 2, page_size: 10, pr_status: "10", pr_payer: "8", pr_type: "1", from_date: "2026-12-01", to_date: "2026-12-03", pr_search: "ali" }
        expect(dump(mount().container)).toMatchSnapshot()
        expect(state.getCalls.filter((c) => c[0] === "checkout/kassa/payment-requests").map((c) => c[1])).toMatchSnapshot()
    })
    it("oddiy foydalanuvchi, control yo'q: faqat o'zi yaratgan bekor qilinadi", () => {
        state.profile = { id: 5, is_superuser: false }
        state.list = { results: rows, count: 4, total_pages: 1 }
        expect(dump(mount().container)).toMatchSnapshot()
    })
    it("control huquqi bor", () => {
        state.profile = { id: 99, is_superuser: false }; state.hasControl = true
        state.list = { results: rows, count: 4, total_pages: 1 }
        expect(dump(mount().container)).toMatchSnapshot()
    })
    it("payer (payer_type 2) o'z so'rovini to'laydi", () => {
        state.profile = { id: 8, is_superuser: false }
        state.list = { results: [{ ...base, id: 7, payer_type: 2, payer: 8, payer_name: "Kassir", creator: 1 }], count: 1, total_pages: 1 }
        expect(dump(mount().container)).toMatchSnapshot()
    })
    it("to'lanmoqda (loading)", () => {
        state.profile = { id: 1, is_superuser: true }; state.paying = true
        state.list = { results: [rows[0]], count: 1, total_pages: 1 }
        expect(dump(mount().container)).toMatchSnapshot()
    })
})

describe("VstPaymentRequests SUBMIT / xulq", () => {
    const setup = () => {
        state.profile = { id: 1, is_superuser: true }
        state.list = { results: [rows[0]], count: 1, total_pages: 1 }
        return mount()
    }
    it("to'lash: POST url, tana, opsiyalar", () => {
        const { container } = setup()
        fireEvent.click(screen.getByText("vst.gave"))
        expect(state.postCalls.length).toBe(1)
        const call = state.postCalls[0]!
        expect([call[0], call[1], Object.keys(call[2] as object)]).toMatchSnapshot()
        ;(call[2] as { onError: (e: unknown) => void }).onError("xato")
        expect(state.formError).toHaveBeenCalledWith("xato")
        expect(container).toBeTruthy()
    })
    it("G-105: summa majburiy yuboriladi; 'Summa o'zgargan' xatosida ro'yxat yangilanadi", () => {
        setup()
        fireEvent.click(screen.getByText("vst.gave"))
        const call = state.postCalls[0]!
        expect(call[1]).toEqual({ amount: "150000" })
        const onError = (call[2] as { onError: (e: unknown) => void }).onError
        onError("xato")
        expect(state.invalidate).not.toHaveBeenCalled()
        onError({ response: { data: { amount: "Summa o'zgargan, yangilang" } } })
        expect(state.formError).toHaveBeenCalledTimes(2)
        expect(state.invalidate).toHaveBeenCalledTimes(3)
    })
    it("usePost opsiyalari: meta va onSuccess (toast + 3 ta invalidate)", () => {
        setup()
        expect(state.postOpts!.meta).toEqual({ skipGlobalError: true })
        state.postOpts!.onSuccess()
        expect(state.toast).toHaveBeenCalledWith("vst.paid_ok")
        expect(state.invalidate.mock.calls).toMatchSnapshot()
    })
    it("rad etish va bekor qilish modallarini ochadi; tanlangan so'rov modalga uzatiladi", () => {
        const { container } = setup()
        fireEvent.click(screen.getByTitle("vst.reject"))
        expect(state.open).toEqual(["vst-request-reject"])
        const afterReject = dump(container)
        fireEvent.click(screen.getByTitle("vst.cancel"))
        expect(state.open).toEqual(["vst-request-reject", "vst-request-cancel"])
        expect([afterReject, dump(container)]).toMatchSnapshot()
    })
})
