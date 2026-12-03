// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import type { ReactNode } from "react"
import { useController } from "react-hook-form"
import type { Control, UseFormReturn } from "react-hook-form"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// CLEAN-44 (H19): TransferForm bo'linishidan oldingi xulqni qotiruvchi snapshot + SUBMIT (POST warehouse/transfers) testi.
const state = vi.hoisted(() => ({
    stock: undefined as unknown,
    getCalls: [] as unknown[][],
    postCalls: [] as unknown[][],
    postOpts: undefined as undefined | { onSuccess: () => void; onError: (e: unknown) => void },
    pending: false,
    toast: vi.fn(),
    closed: vi.fn(),
    invalidate: vi.fn(),
    events: [] as string[],
}))

vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => ({ t: (k: string) => k }),
}))
vi.mock("sonner", () => ({ toast: { success: (m: string) => state.toast(m) } }))
vi.mock("@tanstack/react-query", async (orig) => ({
    ...(await orig<typeof import("@tanstack/react-query")>()),
    useQueryClient: () => ({ invalidateQueries: (a: unknown) => state.invalidate(a) }),
}))
vi.mock("@/hooks/useModal", () => ({ useModal: (k: string) => { state.events.push(`modal:${k}`); return { closeModal: state.closed } } }))
vi.mock("@/hooks/useGet", () => ({
    useGet: (url: string, o?: unknown) => { state.events.push("get"); state.getCalls.push([url, o]); return { data: state.stock } },
}))
vi.mock("@/hooks/usePost", () => ({
    usePost: (o: never) => { state.events.push("post"); state.postOpts = o; return { mutate: (...a: unknown[]) => state.postCalls.push(a), isPending: state.pending } },
}))
vi.mock("@/components/custom/modal", () => ({
    default: (p: { modalKey: string; title: string; size: string; children: ReactNode }) => <div data-modal={`${p.modalKey}|${p.title}|${p.size}`}>{p.children}</div>,
}))
vi.mock("@/components/form/combobox", () => ({
    FormCombobox: (p: { name: string; control: Control<never>; options: unknown; addButtonProps?: unknown; required?: boolean }) => {
        const { field } = useController({ name: p.name as never, control: p.control })
        return (
            <button type="button" data-combo={`${p.name}|${JSON.stringify(p.options)}|${JSON.stringify(p.addButtonProps)}|${p.required}|${String(field.value)}`} onClick={() => field.onChange(field.value === 2 ? 1 : 2)}>combo</button>
        )
    },
}))
vi.mock("@/components/form/date-picker", () => ({ FormDatePicker: (p: { name: string }) => <i data-date={p.name} /> }))
vi.mock("@/components/form/textarea", () => ({
    default: (p: { name: string; methods: UseFormReturn<never> }) => <textarea data-ta={p.name} onChange={(e) => p.methods.setValue(p.name as never, e.target.value as never)} />,
}))
vi.mock("../transfer-line-card", async (orig) => ({
    ...(await orig<typeof import("../transfer-line-card")>()),
    TransferLineCard: (p: { index: number; form: UseFormReturn<never>; stock: unknown; onRemove: () => void }) => (
        <div data-line={p.index} data-stock={JSON.stringify(p.stock)}>
            <button type="button" data-prod onClick={() => p.form.setValue(`lines.${p.index}.product` as never, 10 as never)}>prod</button>
            <button type="button" data-qty onClick={() => p.form.setValue(`lines.${p.index}.quantity` as never, "3" as never)}>qty</button>
            <button type="button" data-qty-big onClick={() => p.form.setValue(`lines.${p.index}.quantity` as never, "500" as never)}>big</button>
            <button type="button" data-qty-frac onClick={() => p.form.setValue(`lines.${p.index}.quantity` as never, "2.5" as never)}>frac</button>
            <button type="button" data-rm onClick={p.onRemove}>rm</button>
        </div>
    ),
}))

import TransferModal from "../transfer-modal"

const stockRows = [
    { tenant: 2, tenant_name: "B", product: 10, product_name: "Shina", unit_name: "dona", is_serialized: true, qty_left: "5", avg_price: "100" },
    { tenant: 2, tenant_name: "B", product: 11, product_name: "Moy", unit_name: "l", is_serialized: false, qty_left: "20", avg_price: "50" },
]
const tenants = [{ id: 1, name: "A" }, { id: 2, name: "B" }]
const dump = (c: HTMLElement) => c.innerHTML.replace(/id="[^"]*"|aria-[a-z]+="[^"]*"|for="[^"]*"/g, "")
const mount = (fromTenant?: number) => render(<TransferModal fromTenant={fromTenant} tenants={tenants} />)
const submit = () => fireEvent.submit(document.querySelector("form")!)

beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(new Date("2026-12-01T10:00:00Z"))
    Object.assign(state, { stock: { results: stockRows }, getCalls: [], postCalls: [], postOpts: undefined, pending: false, events: [] })
    for (const f of [state.toast, state.closed, state.invalidate]) f.mockClear()
})
afterEach(() => { cleanup(); vi.useRealTimers() })

describe("TransferModal (CLEAN-44 H19)", () => {
    it("snapshot: manba tanlanmagan", () => {
        const { container } = mount()
        expect(dump(container)).toMatchSnapshot()
        expect(state.getCalls[0]).toEqual(["warehouse/other-stock", { params: { tenant: "", page_size: 10000 }, enabled: false }])
        expect(screen.getByText("wh.transfer.err_tenant")).toBeTruthy()
    })
    it("snapshot: fromTenant berilgan -> bitta bo'sh qator, qo'shish tugmasi yoqilgan", () => {
        const { container } = mount(2)
        expect(dump(container)).toMatchSnapshot()
        expect(document.querySelectorAll("[data-line]").length).toBe(1)
        expect(state.getCalls[0]![1]).toEqual({ params: { tenant: 2, page_size: 10000 }, enabled: true })
        expect(screen.getByText("wh.receipt.err_product")).toBeTruthy()
    })
    it("hook/so'rov tartibi (sahifa ochilganda)", () => {
        mount(2)
        expect(state.events.slice(0, 3)).toEqual(["modal:wh-transfer", "get", "post"])
        expect(state.events.filter((e) => e === "get").length).toBe(state.events.filter((e) => e === "post").length)
    })
    it("manba o'zgarsa qatorlar tozalanadi; qator qo'shish va o'chirish", () => {
        mount()
        fireEvent.click(screen.getByText("combo"))
        expect(document.querySelectorAll("[data-line]").length).toBe(0)
        fireEvent.click(screen.getByText("wh.receipt.add_manual"))
        expect(document.querySelectorAll("[data-line]").length).toBe(1)
        fireEvent.click(document.querySelector("[data-rm]")!)
        expect(document.querySelectorAll("[data-line]").length).toBe(0)
        expect(screen.getByText("wh.receipt.err_empty")).toBeTruthy()
    })
    it("tekshiruv xabarlari: miqdor, max, butun, dublikat; jami", () => {
        mount(2)
        fireEvent.click(document.querySelector("[data-prod]")!)
        fireEvent.click(document.querySelector("[data-qty-big]")!)
        expect(screen.getByText("wh.transfer.err_max")).toBeTruthy()
        fireEvent.click(document.querySelector("[data-qty-frac]")!)
        expect(screen.getByText("wh.transfer.err_integer")).toBeTruthy()
        fireEvent.click(document.querySelector("[data-qty]")!)
        expect(screen.queryByText(/wh\.transfer\.err/)).toBeNull()
        expect(document.body.textContent).toContain("page.som")
        expect((document.querySelector("button[type=submit]") as HTMLButtonElement).disabled).toBe(false)
        fireEvent.click(screen.getByText("wh.receipt.add_manual"))
        fireEvent.click(document.querySelectorAll("[data-prod]")[1]!)
        expect(screen.getByText("wh.transfer.err_dup")).toBeTruthy()
    })
    it("SUBMIT: POST warehouse/transfers tanasi qotirilgan; onSuccess toast/yopish/invalidate", async () => {
        mount(2)
        fireEvent.click(document.querySelector("[data-prod]")!)
        fireEvent.click(document.querySelector("[data-qty]")!)
        fireEvent.change(document.querySelector("[data-ta]")!, { target: { value: "  izoh  " } })
        await act(async () => { submit() })
        await waitFor(() => expect(state.postCalls.length).toBe(1))
        expect(state.postCalls[0]).toEqual(["warehouse/transfers", { from_tenant: 2, date: "2026-12-01", comment: "izoh", lines: [{ product: 10, quantity: 3 }] }])
        act(() => state.postOpts!.onSuccess())
        expect(state.toast).toHaveBeenCalledWith("wh.transfer.saved")
        expect(state.closed).toHaveBeenCalledTimes(1)
        const pred = (state.invalidate.mock.calls[0]![0] as { predicate: (q: { queryKey: unknown[] }) => boolean }).predicate
        expect(pred({ queryKey: ["warehouse/x"] })).toBe(true)
        expect(pred({ queryKey: ["trips"] })).toBe(false)
    })
    it("SUBMIT: oddiy (seriyasiz) mahsulot miqdori satr holida, comment bo'sh -> undefined", async () => {
        state.stock = { results: [{ ...stockRows[0], is_serialized: false }] }
        mount(2)
        fireEvent.click(document.querySelector("[data-prod]")!)
        fireEvent.click(document.querySelector("[data-qty]")!)
        await act(async () => { submit() })
        await waitFor(() => expect(state.postCalls.length).toBe(1))
        expect(state.postCalls[0]).toEqual(["warehouse/transfers", { from_tenant: 2, date: "2026-12-01", comment: undefined, lines: [{ product: 10, quantity: "3" }] }])
    })
    it("noto'g'ri forma yuborilmaydi", async () => {
        mount(2)
        await act(async () => { submit() })
        expect(state.postCalls.length).toBe(0)
    })
    it("onError: server xabari ko'rsatiladi", async () => {
        mount(2)
        fireEvent.click(document.querySelector("[data-prod]")!)
        fireEvent.click(document.querySelector("[data-qty]")!)
        act(() => state.postOpts!.onError({ response: { data: { detail: "Xato X" } } }))
        expect(document.body.textContent).toMatch(/Xato X|messages\.error/)
        expect(state.closed).not.toHaveBeenCalled()
    })
    it("pending: submit tugma loading", () => {
        state.pending = true
        const { container } = mount(2)
        expect(dump(container)).toMatchSnapshot()
    })
})
