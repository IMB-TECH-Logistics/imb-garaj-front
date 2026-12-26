// @vitest-environment jsdom
import { act, cleanup, fireEvent, render } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// CLEAN-44 (H19): ReceiptForm bo'linishidan oldingi xulqni qotiruvchi snapshot + SUBMIT testi.
const state = vi.hoisted(() => ({
    order: [] as string[],
    suppliersOn: false,
    bank: false,
    detail: undefined as unknown,
    products: [] as unknown[],
    suppliers: [] as unknown[],
    posts: [] as unknown[][],
    patches: [] as unknown[][],
    opts: [] as { onSuccess?: (d: unknown) => void; onError?: (e: unknown) => void }[],
    toast: [] as string[],
    closed: 0,
    refresh: 0,
    invalidate: [] as unknown[],
    sec: {} as Record<string, Record<string, unknown>>,
    gets: [] as unknown[][],
}))

vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => ({ t: (k: string, o?: Record<string, unknown>) => (o ? `${k}:${JSON.stringify(o)}` : k) }),
}))
vi.mock("sonner", () => ({ toast: { success: (m: string) => state.toast.push(m) } }))
vi.mock("@tanstack/react-query", () => ({
    useQueryClient: () => { state.order.push("useQueryClient"); return { invalidateQueries: (a: { predicate: (q: unknown) => boolean }) => state.invalidate.push([a.predicate({ queryKey: ["warehouse/x"] }), a.predicate({ queryKey: ["other"] })]) } },
}))
vi.mock("@/components/custom/modal", () => ({
    default: (p: { modalKey: string; title: string; size: string; children: ReactNode }) => <div data-modal={`${p.modalKey}|${p.title}|${p.size}`}>{p.children}</div>,
}))
vi.mock("@/hooks/useModal", () => ({ useModal: (k: string) => { state.order.push(`useModal:${k}`); return { closeModal: () => { state.closed++ } } } }))
vi.mock("@/hooks/useGet", () => ({
    useGet: (url: string, o: unknown) => { state.order.push("useGet"); state.gets.push([url, o]); return { data: state.detail } },
}))
vi.mock("@/hooks/usePost", () => ({
    usePost: (o: (typeof state.opts)[number]) => { state.order.push("usePost"); state.opts.push(o); return { mutate: (...a: unknown[]) => state.posts.push(a), isPending: false } },
}))
vi.mock("@/hooks/usePatch", () => ({
    usePatch: (o: (typeof state.opts)[number]) => { state.order.push("usePatch"); state.opts.push(o); return { mutate: (...a: unknown[]) => state.patches.push(a), isPending: false } },
}))
vi.mock("@/pages/home/kontragent/api", () => ({
    KONTRAGENT_PURCHASES: "kontragent/purchases",
    onApiError: (m: string) => `onError:${m}`,
    useKontragents: (...a: unknown[]) => { state.order.push(`useKontragents:${a.join(",")}`); return { data: state.suppliers } },
    useRefreshFinance: () => { state.order.push("useRefreshFinance"); return () => { state.refresh++ } },
}))
vi.mock("@/hooks/use-vst-finance", () => ({ useSuppliersOn: () => { state.order.push("useSuppliersOn"); return state.suppliersOn } }))
vi.mock("@/components/custom/payment-method", () => ({ useBankEnabled: () => { state.order.push("useBankEnabled"); return state.bank } }))
vi.mock("../use-catalog", () => ({ useCatalog: () => { state.order.push("useCatalog"); return { data: { results: state.products } } } }))
vi.mock("../receipt-sections", () => ({
    ReceiptLinesSection: (p: Record<string, unknown>) => { state.sec.lines = p; return <div data-lines={`${(p.fields as unknown[]).length}|${p.total}`} /> },
    ReceiptMetaSection: (p: Record<string, unknown>) => { state.sec.meta = p; return <div data-meta={`${p.withSupplier}|${p.usedPriceChanged}|${JSON.stringify(p.suppliers)}`} /> },
    ReceiptPaymentSection: (p: Record<string, unknown>) => { state.sec.pay = p; return <div data-pay={`${p.withSupplier}|${p.bankEnabled}|${p.via}|${p.total}|${p.debtLeft}`} /> },
}))

import ReceiptModal from "../receipt-modal"

type Form = { reset: (v: unknown) => void; setValue: (k: string, v: unknown) => void; getValues: () => unknown }
const form = () => state.sec.lines!.form as Form
const main = () => state.opts.slice(-3)[1]!
const purchase = () => state.opts.slice(-3)[0]!
const clean = (s: string) => s.replace(/id="[^"]*"|aria-[a-z]+="[^"]*"|for="[^"]*"/g, "")
const mount = (id?: number) => render(<ReceiptModal receiptId={id} />)
const line = (o: Record<string, unknown> = {}) => ({ product: 1, quantity: "2", unit_price: "100", factory_numbers: [], ...o })
const fill = (v: Record<string, unknown>) => act(() => form().reset({ date: "2026-12-01", comment: "", price_fix_reason: "", lines: [], supplier: "", paid_now: "", ...v }))
const submit = async (c: HTMLElement) => { await act(async () => { fireEvent.submit(c.querySelector("form")!) }) }
const btn = (c: HTMLElement) => c.querySelector("button[type=submit]") as HTMLButtonElement
const err = (c: HTMLElement) => c.querySelector("span.text-destructive")?.textContent

beforeEach(() => {
    Object.assign(state, { order: [], suppliersOn: false, bank: false, detail: undefined, suppliers: [], posts: [], patches: [], opts: [], toast: [], closed: 0, refresh: 0, invalidate: [], sec: {}, gets: [],
        products: [{ id: 1, is_serialized: false }, { id: 2, is_serialized: true }] })
    vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(new Date("2026-12-03T10:00:00Z"))
})
afterEach(() => { cleanup(); vi.useRealTimers() })

describe("ReceiptModal (CLEAN-44 H19)", () => {
    it("create: snapshot + hook/API chaqiruv tartibi", () => {
        const { container } = mount()
        expect(clean(container.innerHTML)).toMatchSnapshot()
        expect({ order: state.order, gets: state.gets }).toMatchSnapshot()
    })
    it("edit: snapshot (detail yuklangan) + tartib", () => {
        state.detail = { id: 9, date: "2026-11-01", comment: "izoh", lots: [{ id: 5, product: 1, unit_price: "50.00", qty_in: "3", qty_left: "1", factory_number: null, is_used: true }] }
        const { container } = mount(9)
        expect(clean(container.innerHTML)).toMatchSnapshot()
        expect({ order: state.order, gets: state.gets, values: form().getValues() }).toMatchSnapshot()
    })
    it("create: initialProduct berilsa mahsulot tanlangan qator bilan ochiladi", () => {
        render(<ReceiptModal initialProduct={1} />)
        expect((form().getValues() as { lines: unknown[] }).lines).toEqual([{ product: 1, quantity: "1", unit_price: "", factory_numbers: [] }])
    })
    it("edit receiptId=0: forma ko'rsatilmaydi", () => {
        const { container } = mount(0)
        expect(clean(container.innerHTML)).toMatchSnapshot()
    })
    it("create submit: POST warehouse receipts tanasi", async () => {
        const { container } = mount()
        fill({ comment: " salom ", lines: [line(), line({ product: 2, quantity: "2", factory_numbers: [" A1 ", "", "B2"] })] })
        await submit(container)
        expect(state.posts).toMatchSnapshot()
        expect(state.patches).toEqual([])
        main().onSuccess!({ id: 77 })
        expect(state.toast).toEqual(["wh.receipt.saved"]); expect(state.closed).toBe(1)
        expect(state.invalidate).toEqual([[true, false]])
        expect(state.posts.length).toBe(1)
    })
    it("create submit: ta'minotchi + bank to'lovi + onSuccess purchase POST", async () => {
        state.suppliersOn = true; state.bank = true; state.suppliers = [{ id: 4 }]
        const { container } = mount()
        await act(async () => { (state.sec.pay!.setVia as (v: string) => void)("bank") })
        fill({ supplier: 4, paid_now: 150, lines: [line()] })
        await submit(container)
        expect(state.posts).toMatchSnapshot()
        main().onSuccess!({ id: 12 })
        expect(state.posts[1]).toEqual(["kontragent/purchases", { receipt: 12, kontragent: 4, paid_now: 150, via: "bank" }])
        const purchaseOpts = purchase() as { onSuccess: (d: unknown) => void }
        purchaseOpts.onSuccess({ payment_request: 3, bank_transaction: 8 })
        expect(state.toast).toEqual(["wh.receipt.saved", "wh.receipt.bank_paid", "wh.receipt.kassa_request_sent"])
        expect(state.refresh).toBe(1)
    })
    it("qarz uchun ta'minotchi kerak; bank to'lov uchun ham", async () => {
        state.suppliersOn = true; state.bank = true
        const { container } = mount()
        fill({ paid_now: 50, lines: [line()] })
        await submit(container)
        expect(err(container)).toBe("wh.receipt.err_debt_needs_supplier")
        await act(async () => { (state.sec.pay!.setVia as (v: string) => void)("bank") })
        fill({ paid_now: 200, lines: [line()] })
        await submit(container)
        expect(err(container)).toBe("wh.receipt.err_bank_needs_supplier")
        expect(state.posts).toEqual([])
    })
    it("edit submit: PATCH tanasi, price_fix_reason", async () => {
        state.detail = { id: 9, date: "2026-11-01", comment: null, lots: [{ id: 5, product: 1, unit_price: "50.00", qty_in: "3", qty_left: "1", factory_number: null, is_used: true }] }
        const { container } = mount(9)
        expect(btn(container).disabled).toBe(false)
        fill({ lines: [line({ lot: 5, used: true, orig_price: "50", unit_price: "60" })] })
        expect(err(container)).toBe("wh.receipt.err_price_fix_reason")
        expect(btn(container).disabled).toBe(true)
        fill({ price_fix_reason: " narx xato ", lines: [line({ lot: 5, used: true, orig_price: "50", unit_price: "60" })] })
        await submit(container)
        expect(state.patches).toMatchSnapshot()
        expect(state.posts).toEqual([])
    })
    it("ttekshiruv xatolari", () => {
        const { container } = mount()
        const cases: Record<string, unknown>[] = [
            { lines: [] }, { lines: [line({ product: "" })] }, { lines: [line({ quantity: "0" })] },
            { lines: [line({ unit_price: "" })] },
            { lines: [line({ product: 2, quantity: "2", factory_numbers: ["A", "A"] })] }, { lines: [line()] },
        ]
        const out = cases.map((c) => { fill(c); return err(container) ?? null })
        expect(out).toMatchSnapshot()
    })
    it("server xatosi ko'rsatiladi", () => {
        const { container } = mount()
        fill({ lines: [line()] })
        act(() => main().onError!({ response: { data: { detail: "Xato X" } } }))
        expect(err(container)).toMatchSnapshot()
        act(() => main().onError!({}))
        expect(err(container)).toBe("messages.error")
    })
})
