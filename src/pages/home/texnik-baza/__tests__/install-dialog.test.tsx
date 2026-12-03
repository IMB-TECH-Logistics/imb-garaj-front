// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, act } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

type Opts = { onSuccess?: () => void; onError?: (e: unknown) => void }
const state = vi.hoisted(() => ({
    data: undefined as unknown,
    loading: false,
    pending: false,
    calls: [] as unknown[][],
    opts: undefined as unknown,
    getArgs: [] as unknown[][],
    invalidate: vi.fn(),
    toast: vi.fn(),
    formError: vi.fn(),
}))

vi.mock("react-i18next", async (orig) => ({ ...(await orig<object>()), useTranslation: () => ({ t: (k: string, o?: Record<string, unknown>) => (o ? `${k}:${JSON.stringify(o)}` : k) }) }))
vi.mock("sonner", () => ({ toast: { success: (m: string) => state.toast(m), error: vi.fn() } }))
vi.mock("@tanstack/react-query", async (orig) => ({ ...(await orig<object>()), useQueryClient: () => ({ invalidateQueries: state.invalidate }) }))
vi.mock("@/lib/today-iso", () => ({ todayIso: () => "2026-12-03" }))
vi.mock("@/lib/show-form-errors", () => ({ handleFormError: (e: unknown) => state.formError(e) }))
vi.mock("@/components/ui/datepicker", () => ({
    DatePicker: (p: { date: string; setDate: (d: string) => void; placeholder: string }) => (
        <button type="button" data-testid="dp" data-date={p.date} onClick={() => p.setDate("2026-11-30")}>{p.placeholder}</button>
    ),
}))
vi.mock("@/hooks/useGet", () => ({
    useGet: (...a: unknown[]) => { state.getArgs.push(a); return { data: state.data, isLoading: state.loading } },
}))
vi.mock("@/hooks/usePost", () => ({
    usePost: (o: unknown) => { state.opts = o; return { mutate: (...a: unknown[]) => state.calls.push(a), isPending: state.pending } },
}))

import InstallDialog from "../install-dialog"
import type { Tire } from "../types"

const tires = [
    { lot_id: 1, factory_number: "F-1", product_name: "Michelin", condition: "new", km_total: 1200, km_limit: 80000 },
    { lot_id: 2, factory_number: null, product_name: "Bridgestone", condition: "used", km_total: 45000, km_limit: null },
]
const old = { factory_number: "OLD-9", product_name: "Old tire" } as unknown as Tire
const label = (c: string) => `L(${c})`
const clean = (s: string) => s.replace(/id="[^"]*"|aria-[a-z]+="[^"]*"|for="[^"]*"/g, "")
const body = () => clean(document.body.innerHTML)
const mount = (target: { position: string; old?: Tire } | null, onClose = vi.fn()) => {
    render(<InstallDialog id={7} target={target} label={label} onClose={onClose} />)
    return onClose
}

beforeEach(() => { vi.useFakeTimers({ shouldAdvanceTime: true }) })
afterEach(() => {
    cleanup(); vi.useRealTimers()
    Object.assign(state, { data: undefined, loading: false, pending: false, calls: [], opts: undefined, getArgs: [] })
    state.invalidate.mockClear(); state.toast.mockClear(); state.formError.mockClear()
})

describe("InstallDialog render", () => {
    it("yopiq", () => { mount(null); expect(body()).toMatchSnapshot() })
    it("yuklanish", () => { state.loading = true; mount({ position: "A1" }); expect(body()).toMatchSnapshot() })
    it("bo'sh ro'yxat", () => { state.data = []; mount({ position: "A1" }); expect(body()).toMatchSnapshot() })
    it("ro'yxat, yangi o'rnatish", () => { state.data = tires; mount({ position: "A1" }); expect(body()).toMatchSnapshot() })
    it("ro'yxat, almashtirish (eski shina)", () => { state.data = tires; mount({ position: "A1", old }); expect(body()).toMatchSnapshot() })
    it("yuborilmoqda", () => { state.data = tires; state.pending = true; mount({ position: "A1" }); fireEvent.click(screen.getByText("Michelin")); expect(body()).toMatchSnapshot() })
    it("massiv emas data", () => { state.data = { x: 1 }; mount({ position: "A1" }); expect(body()).toMatchSnapshot() })
})

describe("InstallDialog xulq", () => {
    it("tanlamasdan submit qilinmaydi", () => {
        state.data = tires; mount({ position: "A1" })
        fireEvent.click(screen.getByText("tb.install_tire", { selector: "button" }))
        expect(state.calls).toEqual([])
    })
    it("submit: yangi o'rnatish, odometrsiz", () => {
        state.data = tires; mount({ position: "A1" })
        fireEvent.click(screen.getByText("Michelin"))
        fireEvent.click(screen.getByText("tb.install_tire", { selector: "button" }))
        expect(state.calls).toMatchSnapshot()
    })
    it("submit: almashtirish, odometr, sana, repair", () => {
        state.data = tires; mount({ position: "B2", old })
        fireEvent.click(screen.getByText("Bridgestone"))
        fireEvent.click(screen.getByTestId("dp"))
        fireEvent.change(document.querySelector("input[type=number]")!, { target: { value: "12345" } })
        fireEvent.click(screen.getAllByRole("radio")[1]!)
        expect(body()).toMatchSnapshot()
        fireEvent.click(screen.getByText("tb.replace_tire", { selector: "button" }))
        expect(state.calls).toMatchSnapshot()
    })
    it("qidiruv debounce 350ms", () => {
        state.data = tires; mount({ position: "A1" })
        fireEvent.change(screen.getByPlaceholderText("tb.search_tire"), { target: { value: "  mich " } })
        act(() => { vi.advanceTimersByTime(349) })
        const before = state.getArgs[state.getArgs.length - 1]
        act(() => { vi.advanceTimersByTime(2) })
        expect([before, state.getArgs[state.getArgs.length - 1]]).toMatchSnapshot()
    })
    it("onSuccess", () => {
        state.data = tires; const close = mount({ position: "A1" })
        act(() => { (state.opts as Opts).onSuccess!() })
        expect(state.toast).toHaveBeenCalledWith("tb.installed_ok")
        expect(state.invalidate).toHaveBeenCalledTimes(1)
        const pred = (state.invalidate.mock.calls[0]![0] as { predicate: (q: { queryKey: unknown[] }) => boolean }).predicate
        expect([pred({ queryKey: ["/tech-base/1"] }), pred({ queryKey: ["x"] })]).toMatchSnapshot()
        expect(close).toHaveBeenCalledTimes(1)
    })
    it("onError: maydon xatolari ko'rsatiladi", () => {
        state.data = tires; mount({ position: "A1", old })
        act(() => { (state.opts as Opts).onError!({ response: { data: { lot_id: ["Bor emas"], date: "Kech", odometer: ["Kichik"], old_action: ["Noto'g'ri"], position: ["Band"] } } }) })
        expect(state.formError).toHaveBeenCalledTimes(1)
        expect(body()).toMatchSnapshot()
    })
    it("Bekor qilish onClose chaqiradi; qayta ochilganda holat tiklanadi", () => {
        state.data = tires
        const close = vi.fn()
        const { rerender } = render(<InstallDialog id={7} target={{ position: "A1" }} label={label} onClose={close} />)
        fireEvent.click(screen.getByText("Michelin"))
        fireEvent.click(screen.getByText("actions.cancel"))
        expect(close).toHaveBeenCalledTimes(1)
        rerender(<InstallDialog id={7} target={null} label={label} onClose={close} />)
        rerender(<InstallDialog id={7} target={{ position: "A1" }} label={label} onClose={close} />)
        expect(body()).toMatchSnapshot()
    })
})
