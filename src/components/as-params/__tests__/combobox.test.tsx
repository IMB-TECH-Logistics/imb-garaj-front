// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// CLEAN-44 (H21): ParamCombobox bo'linishidan oldingi xulqni qotiruvchi snapshot + handler testi.
// Pul yubormaydi — URL search param navigatsiyasi; navigate chaqiruv argumentlari qotirilgan.
const state = vi.hoisted(() => ({
    log: [] as string[],
    search: {} as Record<string, unknown>,
    navigate: vi.fn(),
    onOpenChange: undefined as undefined | ((o: boolean) => void),
}))

vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => { state.log.push("t"); return { t: (k: string) => k } },
}))
vi.mock("@tanstack/react-router", () => ({
    useNavigate: () => { state.log.push("navigate"); return state.navigate },
    useSearch: () => { state.log.push("search"); return state.search },
}))
vi.mock("@/components/ui/button", () => ({
    Button: ({ children, loading: _l, ...p }: { children: ReactNode } & Record<string, unknown>) => <button data-btn {...(p as object)}>{children}</button>,
}))
vi.mock("@/components/ui/skeleton", () => ({ Skeleton: (p: { className: string }) => <i data-sk={p.className} /> }))
vi.mock("@/components/ui/popover", () => ({
    Popover: (p: { open: boolean; modal?: boolean; onOpenChange: (o: boolean) => void; children: ReactNode }) => { state.onOpenChange = p.onOpenChange; return <div data-pop={`${p.open}|${p.modal}`}>{p.children}</div> },
    PopoverTrigger: (p: { children: ReactNode }) => <div data-trg>{p.children}</div>,
    PopoverContent: (p: { className: string; children: ReactNode }) => <div data-content={p.className}>{p.children}</div>,
}))
vi.mock("@/components/ui/command", () => ({
    Command: (p: { shouldFilter: boolean; children: ReactNode }) => <div data-cmd={String(p.shouldFilter)}>{p.children}</div>,
    CommandEmpty: (p: { children: ReactNode }) => <div data-empty>{p.children}</div>,
    CommandGroup: (p: { children: ReactNode }) => <div data-group>{p.children}</div>,
    CommandList: (p: { children: ReactNode }) => <div data-list>{p.children}</div>,
    CommandInput: (p: { placeholder?: string; value: string; onValueChange: (t: string) => void }) => <input data-ci placeholder={p.placeholder} value={p.value} onChange={(e) => p.onValueChange(e.target.value)} />,
    CommandItem: (p: { className?: string; onSelect?: () => void; children: ReactNode }) => <div data-item={p.className} onClick={p.onSelect}>{p.children}</div>,
}))

import { ParamCombobox } from "../combobox"

const options = [{ id: 1, name: "Alpha" }, { id: 2, name: "Beta" }, { id: 3, name: "Gamma" }]
const dump = (c: HTMLElement) => c.innerHTML.replace(/id="[^"]*"|aria-[a-z]+="[^"]*"|for="[^"]*"/g, "")

beforeEach(() => {
    state.log = []; state.search = {}; state.navigate.mockClear()
    vi.useRealTimers()
})
afterEach(cleanup)

describe("ParamCombobox (CLEAN-44 H21)", () => {
    it("snapshot: tanlanmagan, tanlangan (tartib o'zgaradi), yuklanmoqda, xato, renderOption, qidiruvsiz", () => {
        const { container, rerender } = render(<ParamCombobox options={options} paramName="p" label="Lbl" />)
        expect(dump(container)).toMatchSnapshot()
        state.search = { p: "2" }
        rerender(<ParamCombobox options={options} paramName="p" label="Lbl" isError />)
        expect(dump(container)).toMatchSnapshot()
        rerender(<ParamCombobox options={options} paramName="p" label="Lbl" isLoading skeletonCount={2} isSearch={false} renderOption={(d) => <b>{d.name}!</b>} className="cc" addButtonProps={{ disabled: true }} onSearchChange={() => undefined} />)
        expect(dump(container)).toMatchSnapshot()
    })
    it("snapshot: options {results}, {data}, noto'g'ri; tenant guruhlash; kalit nomlari", () => {
        const a = render(<ParamCombobox options={{ results: options } as never} paramName="p" />)
        expect(dump(a.container)).toMatchSnapshot()
        cleanup()
        expect(dump(render(<ParamCombobox options={{ data: options } as never} paramName="p" />).container)).toMatchSnapshot()
        cleanup()
        expect(dump(render(<ParamCombobox options={"x" as never} paramName="p" />).container)).toMatchSnapshot()
        cleanup()
        const dup = [{ id: 1, name: "Same", tenant: 1 }, { id: 2, name: "Same", tenant: 2 }, { id: 3, name: "Other", tenant: 1 }]
        expect(dump(render(<ParamCombobox options={dup} paramName="p" />).container)).toMatchSnapshot()
        cleanup()
        expect(dump(render(<ParamCombobox options={[{ code: "x", title: "T" }]} labelKey="title" valueKey="code" paramName="p" />).container)).toMatchSnapshot()
    })
    it("hook tartibi", () => {
        render(<ParamCombobox options={options} paramName="p" />)
        expect(state.log.slice(0, 3)).toEqual(["navigate", "t", "search"])
    })
    it("tanlash: navigate({to, search}), asloClear, page tozalanadi, handlerlar", () => {
        state.search = { p: "1", page: 4, a: "x", b: "y", keep: "k" }
        const onSearchChange = vi.fn(); const handleSelectItem = vi.fn()
        render(<ParamCombobox options={options} paramName="p" asloClear={["a", "b"]} onSearchChange={onSearchChange} handleSelectItem={handleSelectItem} />)
        fireEvent.click(screen.getByText("Gamma"))
        const expected = { p: 3, page: undefined, keep: "k" }
        expect(state.navigate).toHaveBeenCalledWith({ to: location.pathname, search: expected })
        expect(onSearchChange).toHaveBeenCalledWith("")
        expect(handleSelectItem).toHaveBeenCalledWith(expected)
    })
    it("tozalash (X) tugmasi: navigate({search}) hammasi undefined", () => {
        state.search = { p: "1", page: 4, a: "x", keep: "k" }
        const { container } = render(<ParamCombobox options={options} paramName="p" asloClear={["a"]} />)
        fireEvent.click(container.querySelector("span.text-red-600 svg") as unknown as Element)
        expect(state.navigate).toHaveBeenCalledWith({ search: { p: undefined, page: undefined, a: undefined, keep: "k" } })
    })
    it("qidiruv: debounce bilan onSearchChange; inputValue", () => {
        vi.useFakeTimers()
        const onSearchChange = vi.fn()
        const { container } = render(<ParamCombobox options={options} paramName="p" onSearchChange={onSearchChange} />)
        fireEvent.change(container.querySelector("[data-ci]") as HTMLElement, { target: { value: "ab" } })
        expect((container.querySelector("[data-ci]") as HTMLInputElement).value).toBe("ab")
        expect(onSearchChange).not.toHaveBeenCalled()
        act(() => { vi.advanceTimersByTime(5000) })
        expect(onSearchChange).toHaveBeenCalledWith("ab")
    })
    it("defaultOpt effekti: faqat o'zgarganda navigate", () => {
        state.search = { q: 1 }
        const { rerender } = render(<ParamCombobox options={options} paramName="p" />)
        expect(state.navigate).not.toHaveBeenCalled()
        const d = options[1]
        rerender(<ParamCombobox options={options} paramName="p" defaultOpt={d as never} />)
        expect(state.navigate).toHaveBeenCalledTimes(1)
        expect(state.navigate).toHaveBeenCalledWith({ search: { q: 1, p: 2 } })
        rerender(<ParamCombobox options={options} paramName="p" defaultOpt={d as never} />)
        expect(state.navigate).toHaveBeenCalledTimes(1)
    })
    it("popover ochilish holati", () => {
        const { container } = render(<ParamCombobox options={options} paramName="p" />)
        act(() => state.onOpenChange?.(true))
        expect(container.querySelector("[data-pop]")?.getAttribute("data-pop")).toBe("true|true")
    })
})
