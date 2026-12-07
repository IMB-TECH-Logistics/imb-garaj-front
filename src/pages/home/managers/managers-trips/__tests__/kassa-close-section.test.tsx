// @vitest-environment jsdom
import { act, cleanup, fireEvent, render } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"

type Cb = (arg: { original: unknown }) => void
const state = vi.hoisted(() => ({
    get: {} as Record<string, unknown>,
    loading: false,
    patchCalls: [] as unknown[][],
    patchPending: false,
    onChange: [] as unknown[],
}))

const tr = vi.hoisted(() => (k: string, o?: Record<string, unknown>) => (o ? `${k}${JSON.stringify(o)}` : k))
vi.mock("react-i18next", async (orig) => ({ ...(await orig<object>()), useTranslation: () => ({ t: tr }) }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("@tanstack/react-query", async (orig) => ({ ...(await orig<object>()), useQueryClient: () => ({ invalidateQueries: vi.fn() }) }))
vi.mock("@/hooks/useModal", () => ({ useModal: () => ({ isOpen: true, openModal: vi.fn(), closeModal: vi.fn() }) }))
vi.mock("@/hooks/useGet", () => ({
    useGet: (key: string) => ({ data: state.get[key], isLoading: state.loading }),
}))
vi.mock("@/hooks/usePatch", () => ({
    usePatch: () => ({ mutate: (...a: unknown[]) => { state.patchCalls.push(a) }, isPending: state.patchPending }),
}))
vi.mock("@/components/custom/modal", () => ({ default: ({ children }: { children: ReactNode }) => <div data-testid="modal">{children}</div> }))
vi.mock("@/components/custom/delete-modal", () => ({ default: () => null }))
vi.mock("./pending-advances", () => ({ default: () => null }))
vi.mock("../pending-advances", () => ({ default: () => null }))
vi.mock("../split-preview", () => ({ default: () => <i>split</i> }))
vi.mock("@/components/ui/accordion", () => ({
    Accordion: ({ children }: { children: ReactNode }) => <div>{children}</div>,
    AccordionItem: ({ children }: { children: ReactNode }) => <div>{children}</div>,
    AccordionTrigger: ({ children }: { children: ReactNode }) => <div>{children}</div>,
    AccordionContent: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}))
vi.mock("@/components/ui/datatable", () => ({
    DataTable: ({ data, onEdit, onDelete }: { data: unknown[]; onEdit?: Cb; onDelete?: Cb }) => (
        <div data-testid="dt">
            {JSON.stringify(data)}
            {data.map((d, i) => (
                <span key={i}>
                    {onEdit && <button data-edit={i} onClick={() => onEdit({ original: d })}>e</button>}
                    {onDelete && <button data-del={i} onClick={() => onDelete({ original: d })}>d</button>}
                </span>
            ))}
        </div>
    ),
}))

import KassaCloseSection from "../kassa-close-section"
import { MANAGERS_CASHFLOW, MANAGERS_ORDERS } from "@/constants/api-endpoints"

const preview = {
    given: 1000000, earned: 500000, spent: 200000, due: 1300000, carry_in: 50000, salary_default: 0,
    carry_from: [{ trip: 1, start: "2026-01-01", end: "2026-01-09", amount: 50000 }],
    expenses: [{ id: 7, amount: 200000, category: 2, category_name: "Yoqilg'i", comment: "izoh", date: "2026-01-03" }],
    salary_orders: [
        { order: 11, route: "A → B", date: "2026-01-02", status_label: null, tariff: 300000, amount: null },
        { order: 12, route: "B → C", date: null, status_label: null, tariff: null, amount: 150000 },
    ],
    empty_leg_salary: { label: "ELS", count: 1, amount: 10000, legs: [{ id: 1, route: "X", start: null, end: null, km: 5, amount: 10000 }] },
}
const flows = { results: [
    { id: 1, action: 2, amount: 100, comment: "a", created: "2026-01-02T10:00:00Z", loading_name: null, unloading_name: null, payment_type_name: null },
    { id: 2, action: 1, amount: 200, comment: "i", created: "2026-01-03T10:00:00Z", loading_name: null, unloading_name: null, payment_type_name: null },
] }
const setup = (closeDate?: string) => {
    const onChange = (s: unknown) => { state.onChange.push(s) }
    return render(<KassaCloseSection tripId={5} onChange={onChange} closeDate={closeDate} tech={<b>tech</b>} />)
}
const html = (c: HTMLElement) => c.innerHTML.replace(/id="[^"]*"|aria-[a-z]+="[^"]*"|for="[^"]*"/g, "")
const fill = () => {
    state.get = {
        "checkout/kassa-v2/trips/5/close-preview": preview,
        "checkout/kassa-v2/expense-categories": [{ id: 2, name: "Yoqilg'i" }, { id: 3, name: "Boshqa" }],
        [MANAGERS_CASHFLOW]: flows,
        [MANAGERS_ORDERS]: { results: [] },
        "checkout/kassa-v2/requests": { results: [{ amount: "100.50" }, { amount: "200.25" }] },
    }
}
afterEach(() => { cleanup(); state.get = {}; state.loading = false; state.patchCalls = []; state.patchPending = false; state.onChange = [] })

describe("KassaCloseSection render", () => {
    it("yuklanish", () => { state.loading = true; expect(html(setup().container)).toMatchSnapshot() })
    it("preview yo'q", () => { expect(html(setup().container)).toMatchSnapshot() })
    it("to'la (preview + oqimlar)", () => {
        fill()
        const { container } = setup()
        expect(html(container)).toMatchSnapshot()
        expect(state.onChange[state.onChange.length - 1]).toMatchSnapshot()
    })
    it("closeDate bilan (oqimlar filtrlanadi)", () => {
        fill()
        const { container } = setup("2026-01-02")
        expect(html(container)).toMatchSnapshot()
        expect(state.onChange[state.onChange.length - 1]).toMatchSnapshot()
    })
    it("preview.salary_orders yo'q -> orders'dan", () => {
        fill()
        state.get["checkout/kassa-v2/trips/5/close-preview"] = { ...preview, salary_orders: undefined }
        state.get[MANAGERS_ORDERS] = { results: [{ id: 21, loading_name: "L", unloading_name: "U", date: "2026-02-01", status: 2 }] }
        const { container } = setup()
        expect(html(container)).toMatchSnapshot()
        expect(state.onChange[state.onChange.length - 1]).toMatchSnapshot()
    })
    it("net manfiy (kassir beradi)", () => {
        fill()
        state.get["checkout/kassa-v2/trips/5/close-preview"] = { ...preview, due: 100000, carry_in: -20000 }
        const { container } = setup()
        expect(html(container)).toMatchSnapshot()
        expect(state.onChange[state.onChange.length - 1]).toMatchSnapshot()
    })
})

describe("KassaCloseSection submit", () => {
    it("xarajatni tahrirlash — PATCH URL va tanasi", async () => {
        fill()
        const { container } = setup()
        act(() => { (container.querySelector("button[data-edit='0']") as HTMLElement).click() })
        const forms = container.querySelectorAll("form")
        const amount = forms[0]!.querySelector("input[name='amount']") as HTMLInputElement
        fireEvent.change(amount, { target: { value: "250 000.55" } })
        const select = forms[0]!.querySelector("select") as HTMLSelectElement
        fireEvent.change(select, { target: { value: "3" } })
        const ta = forms[0]!.querySelector("textarea") as HTMLTextAreaElement
        fireEvent.change(ta, { target: { value: "yangi izoh" } })
        await act(async () => { fireEvent.submit(forms[0]!); await new Promise((r) => setTimeout(r, 50)) })
        {
            expect(state.patchCalls.map(([url, body]) => [url, body])).toMatchSnapshot()
            expect(html(container)).toMatchSnapshot()
        }
    })
    it("ish haqi tahrirlash — onChange holati", async () => {
        fill()
        const { container } = setup()
        act(() => { (container.querySelectorAll("button[data-edit='0']")[1] as HTMLElement).click() })
        const forms = container.querySelectorAll("form")
        const amount = forms[1]!.querySelector("input[name='amount']") as HTMLInputElement
        fireEvent.change(amount, { target: { value: "400000" } })
        // G-28: tarifdan (300 000) farq qiladi -> sabab majburiy
        const reason = forms[1]!.querySelector("textarea[name='reason']") as HTMLTextAreaElement
        expect(reason).toBeTruthy()
        fireEvent.change(reason, { target: { value: "bonus" } })
        await act(async () => { fireEvent.submit(forms[1]!); await new Promise((r) => setTimeout(r, 50)) })
        {
            expect(state.onChange[state.onChange.length - 1]).toMatchSnapshot()
            expect(html(container)).toMatchSnapshot()
        }
    })
    it("G-28: tarifdan farqli summa sababsiz saqlanmaydi; tarifga teng bo'lsa sabab maydoni yo'q", async () => {
        fill()
        const { container } = setup()
        act(() => { (container.querySelectorAll("button[data-edit='0']")[1] as HTMLElement).click() })
        const form = container.querySelectorAll("form")[1]!
        const amount = form.querySelector("input[name='amount']") as HTMLInputElement
        fireEvent.change(amount, { target: { value: "300000" } })
        expect(form.querySelector("textarea[name='reason']")).toBeNull()
        fireEvent.change(amount, { target: { value: "250000" } })
        expect(form.querySelector("textarea[name='reason']")).toBeTruthy()
        const before = state.onChange.length
        await act(async () => { fireEvent.submit(form); await new Promise((r) => setTimeout(r, 50)) })
        const last = state.onChange[state.onChange.length - 1] as { salaries: { order: number; amount: number }[] }
        expect(state.onChange.length).toBe(before)
        expect(last.salaries.find((x) => x.order === 11)?.amount).toBe(300000)
    })
    it("G-28 (2-raund): taklif (oylik yozuvi) tarifdan farqli bo'lsa ham sabab so'raladi", async () => {
        // order 12: tarif yo'q (0), oylik yozuvi 150 000 — sababsiz yopib bo'lmaydi
        fill()
        const { container } = setup()
        type St = { ready: boolean; salaries: { order: number; amount: number; reason?: string }[] }
        expect((state.onChange[state.onChange.length - 1] as St).ready).toBe(false)
        act(() => { (container.querySelectorAll("button[data-edit='1']")[0] as HTMLElement).click() })
        const form = container.querySelectorAll("form")[1]!
        const reason = form.querySelector("textarea[name='reason']") as HTMLTextAreaElement
        expect(reason).toBeTruthy()
        fireEvent.change(reason, { target: { value: "kelishilgan" } })
        await act(async () => { fireEvent.submit(form); await new Promise((r) => setTimeout(r, 50)) })
        const last = state.onChange[state.onChange.length - 1] as St
        expect(last.ready).toBe(true)
        expect(last.salaries.find((x) => x.order === 12)).toEqual({ order: 12, amount: 150000, reason: "kelishilgan" })
    })
    it("G-28 (3-raund): prastoy (tarif hisoblanmaydi) tarif bilan solishtirilmaydi — sabab so'ralmaydi", async () => {
        fill()
        state.get["checkout/kassa-v2/trips/5/close-preview"] = {
            ...preview,
            salary_orders: [{ order: 13, route: "A — bekor turish", date: null, status_label: null, tariff: null, amount: 80000, tariff_auto: false }],
        }
        const { container } = setup()
        type St = { ready: boolean; salaries: { order: number; amount: number; reason?: string }[] }
        expect((state.onChange[state.onChange.length - 1] as St).ready).toBe(true)
        act(() => { (container.querySelectorAll("button[data-edit='0']")[1] as HTMLElement).click() })
        const form = container.querySelectorAll("form")[1]!
        fireEvent.change(form.querySelector("input[name='amount']") as HTMLInputElement, { target: { value: "95000" } })
        expect(form.querySelector("textarea[name='reason']")).toBeNull()
        await act(async () => { fireEvent.submit(form); await new Promise((r) => setTimeout(r, 50)) })
        const last = state.onChange[state.onChange.length - 1] as St
        expect(last.ready).toBe(true)
        expect(last.salaries.find((x) => x.order === 13)?.amount).toBe(95000)
    })
})
