// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// CLEAN-44 (H17): TexnikBaza bo'linishidan oldingi xulqni qotiruvchi snapshot testi.
// Pul/forma yuboradigan joy yo'q (faqat GET ro'yxat; AddTrailer ochish bayrog'i) — SUBMIT testi shart emas.
const state = vi.hoisted(() => ({
    list: undefined as unknown,
    loading: false,
    error: undefined as unknown,
    canControl: false,
    getCalls: [] as unknown[][],
    navigate: vi.fn(),
    forbidden: false,
}))

vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => ({ t: (k: string, o?: Record<string, unknown>) => (o ? `${k}:${JSON.stringify(o)}` : k) }),
}))
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => state.navigate }))
vi.mock("@/constants/useUser", () => ({ useHasAction: () => state.canControl }))
vi.mock("@/lib/forbidden", () => ({ isForbidden: () => state.forbidden }))
vi.mock("@/hooks/useGet", () => ({
    useGet: (url: string, o?: unknown) => { state.getCalls.push([url, o]); return { data: state.list, isLoading: state.loading, error: state.error } },
}))
vi.mock("@/components/custom/image", () => ({ default: (p: { src?: string }) => <i data-img={String(p.src)} /> }))
vi.mock("../add-trailer", () => ({ default: (p: { open: boolean; onOpenChange: (o: boolean) => void }) => <div data-add={String(p.open)} onClick={() => p.onOpenChange(false)} /> }))
vi.mock("../../ombor/utils", () => ({ fmtDate: (d: string) => `D(${d})` }))

import TexnikBaza from "../index"

const row = (o: Record<string, unknown> = {}) => ({
    id: 1, plate: "01A123BC", type_name: "Tent", photo: "/p.jpg", coupled: { plate: "T-100", since: "2026-11-01" },
    driver_name: "Ali Valiyev", capacity_tons: null,
    tires: { positions: 6, total: 10, warn: 0, over: 0 }, oil: { status: "ok", pct: 42.4 }, inspection: { status: "warn", lifespan: "2027-01-01" }, ...o,
})
const rows = [
    row(),
    row({ id: 2, plate: "10B456CD", type_name: null, photo: null, coupled: null, driver_name: null, tires: { positions: 4, total: 8, warn: 2, over: 1 }, oil: { status: "over", pct: null }, inspection: { status: "ok", lifespan: null } }),
    row({ id: 3, tires: { positions: 2, total: 2, warn: 0, over: 3 }, capacity_tons: 24.5 }),
]
const clean = (s: string) => s.replace(/id="[^"]*"|aria-[a-z]+="[^"]*"|for="[^"]*"|data-radix-[a-z-]+="[^"]*"/g, "")
const dump = (c: HTMLElement) => clean(c.innerHTML)
const lastParams = () => JSON.stringify((state.getCalls[state.getCalls.length - 1]![1] as { params: unknown }).params)

beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    Object.assign(state, { list: undefined, loading: false, error: undefined, canControl: false, getCalls: [], forbidden: false })
    state.navigate.mockClear()
})
afterEach(() => { cleanup(); vi.useRealTimers() })

describe("TexnikBaza render", () => {
    it("yuklanmoqda", () => { state.loading = true; expect(dump(render(<TexnikBaza />).container)).toMatchSnapshot() })
    it("bo'sh", () => { state.list = { results: [], total_pages: 1 }; expect(dump(render(<TexnikBaza />).container)).toMatchSnapshot() })
    it("yuk mashinalari, control huquqi bilan, ko'p sahifa", () => {
        state.canControl = true; state.list = { results: rows, total_pages: 3 }
        expect(dump(render(<TexnikBaza />).container)).toMatchSnapshot()
    })
    it("ma'lumot yo'q (undefined)", () => { expect(dump(render(<TexnikBaza />).container)).toMatchSnapshot() })
    it("403 -> hech narsa", () => { state.forbidden = true; expect(render(<TexnikBaza />).container.innerHTML).toBe("") })
})

describe("TexnikBaza xulq", () => {
    it("tirkamalar rejimi", () => {
        state.list = { results: rows, total_pages: 1 }
        const { container } = render(<TexnikBaza />)
        fireEvent.mouseDown(screen.getByText("tb.trailer", { selector: "button" }), { button: 0 })
        fireEvent.click(screen.getByText("tb.trailer", { selector: "button" }))
        expect([lastParams(), dump(container)]).toMatchSnapshot()
    })
    it("qidiruv debounce 350ms, sahifa 1 ga qaytadi", () => {
        state.list = { results: rows, total_pages: 3 }
        render(<TexnikBaza />)
        fireEvent.click(screen.getAllByRole("button").find((b) => b.querySelector(".lucide-chevron-right"))!)
        const afterNext = lastParams()
        fireEvent.change(screen.getByPlaceholderText("tb.search"), { target: { value: "  01A " } })
        act(() => { vi.advanceTimersByTime(349) })
        const before = lastParams()
        act(() => { vi.advanceTimersByTime(2) })
        expect([afterNext, before, lastParams()]).toMatchSnapshot()
    })
    it("sahifalash tugmalari", () => {
        state.list = { results: rows, total_pages: 2 }
        const { container } = render(<TexnikBaza />)
        const btn = (cls: string) => screen.getAllByRole("button").find((b) => b.querySelector(cls))!
        const s0 = dump(container)
        fireEvent.click(btn(".lucide-chevron-right"))
        const s1 = dump(container); const p1 = lastParams()
        fireEvent.click(btn(".lucide-chevron-left"))
        expect([s0, s1, p1, lastParams()]).toMatchSnapshot()
    })
    it("qator bosilganda navigatsiya", () => {
        state.list = { results: rows, total_pages: 1 }
        const { container } = render(<TexnikBaza />)
        fireEvent.click(container.querySelectorAll("tbody tr")[1]!)
        expect(state.navigate.mock.calls).toEqual([[{ to: "/texnik-baza/$id", params: { id: "2" } }]])
    })
    it("tirkama qo'shish dialogi ochiladi/yopiladi", () => {
        state.canControl = true; state.list = { results: rows, total_pages: 1 }
        const { container } = render(<TexnikBaza />)
        expect(container.querySelector("[data-add]")!.getAttribute("data-add")).toBe("false")
        fireEvent.click(screen.getByText("tb.add_trailer"))
        expect(container.querySelector("[data-add]")!.getAttribute("data-add")).toBe("true")
        fireEvent.click(container.querySelector("[data-add]")!)
        expect(container.querySelector("[data-add]")!.getAttribute("data-add")).toBe("false")
    })
})
