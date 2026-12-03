// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// CLEAN-44 (H19): RentEditForm bo'linishidan oldingi xulqni qotiruvchi snapshot + SUBMIT testi.
const state = vi.hoisted(() => ({
    log: [] as string[],
    posts: [] as unknown[][],
    patches: [] as unknown[][],
    deletes: [] as unknown[][],
    postFail: false,
    toast: vi.fn(),
    toastErr: vi.fn(),
    closeModal: vi.fn(),
    invalidate: vi.fn(),
    opts: {} as Record<string, Record<string, (...a: unknown[]) => unknown>>,
}))

vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => ({ t: (k: string) => k }),
}))
vi.mock("sonner", () => ({ toast: { success: (m: string) => state.toast(m), error: (m: string) => state.toastErr(m) } }))
vi.mock("@tanstack/react-query", async (orig) => ({
    ...(await orig<typeof import("@tanstack/react-query")>()),
    useQueryClient: () => { state.log.push("useQueryClient"); return { invalidateQueries: state.invalidate } },
}))
vi.mock("@/hooks/useModal", () => ({ useModal: (k: string) => { state.log.push(`useModal:${k}`); return { closeModal: state.closeModal } } }))
vi.mock("@/hooks/usePatch", () => ({
    usePatch: (o: Record<string, (...a: unknown[]) => unknown>) => {
        state.log.push("usePatch"); state.opts.patch = o
        return { mutateAsync: async (...a: unknown[]) => { state.patches.push(a) }, isPending: false }
    },
}))
vi.mock("@/hooks/usePost", () => ({
    usePost: (o: Record<string, (...a: unknown[]) => unknown>) => {
        state.log.push("usePost"); state.opts.post = o
        return { mutateAsync: async (...a: unknown[]) => { state.posts.push(a); if (state.postFail) throw new Error("x") }, isPending: false }
    },
}))
vi.mock("@/hooks/useDelete", () => ({
    useDelete: (o: Record<string, (...a: unknown[]) => unknown>) => {
        state.log.push("useDelete"); state.opts.del = o
        return { mutate: (...a: unknown[]) => { state.deletes.push(a) } }
    },
}))
vi.mock("@/components/form/number-input", async () => {
    const { useController } = await import("react-hook-form")
    return {
        FormNumberInput: (p: { control: never; name: string; label?: string; required?: boolean; thousandSeparator?: string; decimalScale?: number }) => {
            const { field } = useController({ control: p.control, name: p.name as never })
            return <input data-n={p.name} aria-label={p.label} data-req={String(!!p.required)} data-ts={String(p.thousandSeparator)} data-ds={String(p.decimalScale)} value={String(field.value ?? "")} onChange={(e) => field.onChange(e.target.value)} />
        },
    }
})
vi.mock("@/components/form/date-picker", async () => {
    const { useController } = await import("react-hook-form")
    return {
        FormDatePicker: (p: { control: never; name: string; label?: string }) => {
            const { field } = useController({ control: p.control, name: p.name as never })
            return <input data-n={p.name} aria-label={p.label} value={String(field.value ?? "")} onChange={(e) => field.onChange(e.target.value)} />
        },
    }
})
vi.mock("../rent-common", async (orig) => ({
    ...(await orig<typeof import("../rent-common")>()),
    InfoHint: (p: { text: string }) => <i data-hint>{p.text}</i>,
}))

import { RentEditForm } from "../rent-edit-form"
import type { VehicleRent } from "../rent-common"

const rent = (o: Partial<VehicleRent> = {}): VehicleRent => ({
    id: 5, vehicle: 1, plate: "01A123BC", part: "head", kontragent: 2, kontragent_name: "K",
    monthly_usd: "1000", vat_percent: "12", since: null, price_usd: "20000", price_rate: "12500.5", periods: [], ...o,
})
const withPeriods = rent({
    since: "2026-01-01",
    periods: [
        { id: 11, since: "2026-03-01", monthly_usd: "1200", vat_percent: "12" },
        { id: 10, since: "2026-02-01", monthly_usd: "1100", vat_percent: "0" },
    ],
})
const clean = (s: string) => s.replace(/id="[^"]*"|for="[^"]*"/g, "")
const field = (n: string) => document.querySelector(`input[data-n="${n}"]`) as HTMLInputElement
const type = (n: string, v: string) => fireEvent.change(field(n), { target: { value: v } })
const submit = async () => { await act(async () => { fireEvent.submit(document.querySelector("form")!) }); await new Promise((r) => setTimeout(r, 20)) }

beforeEach(() => {
    state.log = []; state.posts = []; state.patches = []; state.deletes = []; state.postFail = false
    for (const f of [state.toast, state.toastErr, state.closeModal, state.invalidate]) f.mockClear()
})
afterEach(() => cleanup())

describe("RentEditForm", () => {
    it("rent null -> hech narsa chizilmaydi, hook tartibi", () => {
        const { container } = render(<RentEditForm rent={null} onDone={vi.fn()} />)
        expect(container.innerHTML).toBe("")
        expect(state.log).toEqual(["useQueryClient", "useModal:vehicle-rent-price", "usePatch", "usePost", "useDelete"])
    })
    it("snapshot: davrsiz ijara", () => {
        const { container } = render(<RentEditForm rent={rent()} onDone={vi.fn()} />)
        expect(clean(container.innerHTML)).toMatchSnapshot()
    })
    it("snapshot: davrlar bilan (tarix, o'chirish tugmalari)", () => {
        const { container } = render(<RentEditForm rent={withPeriods} onDone={vi.fn()} />)
        expect(clean(container.innerHTML)).toMatchSnapshot()
        expect(field("monthly_usd").value).toBe("1200")
        expect(field("price_rate").value).toBe("12500.5")
        expect(field("price_usd").value).toBe("20000")
        expect(field("since").value).toBe("2026-03-01")
    })
    it("forma ikki marta renderda o'chirish so'rovi: faqat period id bilan", () => {
        render(<RentEditForm rent={withPeriods} onDone={vi.fn()} />)
        const btns = screen.getAllByLabelText("actions.delete")
        expect(btns).toHaveLength(2)
        fireEvent.click(btns[0]!)
        expect(state.deletes).toEqual([["kontragent/vehicle-rents/5/periods/10"]])
        act(() => { void state.opts.del!.onSuccess!() })
        expect(state.invalidate).toHaveBeenCalledTimes(1)
        act(() => { state.opts.del!.onError!(new Error("boom")) })
        expect(state.toastErr).toHaveBeenCalledTimes(1)
    })
    it("bekor qilish -> closeModal", () => {
        render(<RentEditForm rent={rent()} onDone={vi.fn()} />)
        fireEvent.click(screen.getByText("actions.cancel"))
        expect(state.closeModal).toHaveBeenCalledTimes(1)
    })
    it("SUBMIT: faqat narx o'zgardi -> PATCH {price_usd, price_rate}, POST yo'q", async () => {
        const onDone = vi.fn()
        render(<RentEditForm rent={rent()} onDone={onDone} />)
        type("price_usd", "25000"); type("price_rate", "")
        await submit()
        expect(state.posts).toEqual([])
        expect(state.patches).toEqual([["kontragent/vehicle-rents/5", { price_usd: 25000, price_rate: null }]])
        expect(state.toast).toHaveBeenCalledWith("messages.success_edit")
        expect(state.invalidate).toHaveBeenCalledTimes(1)
        expect(state.closeModal).toHaveBeenCalledTimes(1)
        expect(onDone).toHaveBeenCalledTimes(1)
    })
    it("SUBMIT: summa o'zgardi, davr yo'q -> PATCH tanasiga monthly/vat", async () => {
        render(<RentEditForm rent={rent()} onDone={vi.fn()} />)
        type("monthly_usd", "1500"); type("vat_percent", "10")
        await submit()
        expect(state.posts).toEqual([])
        expect(state.patches).toEqual([["kontragent/vehicle-rents/5", { price_usd: 20000, price_rate: 12500.5, monthly_usd: 1500, vat_percent: 10 }]])
    })
    it("SUBMIT: summa o'zgardi, davr bor, sana o'zgarmadi -> shu davrni tuzatish POST + PATCH", async () => {
        render(<RentEditForm rent={withPeriods} onDone={vi.fn()} />)
        type("monthly_usd", "1300")
        await submit()
        expect(state.posts).toEqual([["kontragent/vehicle-rents/5/periods", { since: "2026-03-01", monthly_usd: 1300, vat_percent: 12 }]])
        expect(state.patches).toEqual([["kontragent/vehicle-rents/5", { price_usd: 20000, price_rate: 12500.5 }]])
        expect(state.log.length).toBeGreaterThan(0)
    })
    it("SUBMIT: yangi sana + summa -> yangi davr POST + PATCH", async () => {
        render(<RentEditForm rent={withPeriods} onDone={vi.fn()} />)
        type("monthly_usd", "1400"); type("since", "2026-05-01")
        await submit()
        expect(state.posts).toEqual([["kontragent/vehicle-rents/5/periods", { since: "2026-05-01", monthly_usd: 1400, vat_percent: 12 }]])
        expect(state.patches).toHaveLength(1)
        expect(state.patches[0]![1]).toEqual({ price_usd: 20000, price_rate: 12500.5 })
    })
    it("SUBMIT: yangi sana, summa o'zgarmadi, davr/boshlanish yo'q -> PATCH.since", async () => {
        render(<RentEditForm rent={rent()} onDone={vi.fn()} />)
        type("since", "2026-06-01")
        await submit()
        expect(state.posts).toEqual([])
        expect(state.patches).toEqual([["kontragent/vehicle-rents/5", { price_usd: 20000, price_rate: 12500.5, since: "2026-06-01" }]])
    })
    it("SUBMIT: yangi sana, summa o'zgarmadi, lekin davr bor -> POST yangi davr", async () => {
        render(<RentEditForm rent={withPeriods} onDone={vi.fn()} />)
        type("since", "2026-09-01")
        await submit()
        expect(state.posts).toEqual([["kontragent/vehicle-rents/5/periods", { since: "2026-09-01", monthly_usd: 1200, vat_percent: 12 }]])
        expect(state.patches).toHaveLength(1)
    })
    it("SUBMIT: POST xato -> PATCH ketmaydi, yopilmaydi; onError toast", async () => {
        const onDone = vi.fn()
        state.postFail = true
        render(<RentEditForm rent={withPeriods} onDone={onDone} />)
        type("monthly_usd", "1300")
        await submit()
        expect(state.patches).toEqual([])
        expect(state.closeModal).not.toHaveBeenCalled()
        expect(onDone).not.toHaveBeenCalled()
        act(() => { state.opts.post!.onError!(new Error("boom")) })
        expect(state.toastErr).toHaveBeenCalledTimes(1)
    })
    it("SUBMIT: monthly_usd 0 -> tekshiruv, so'rov yo'q", async () => {
        render(<RentEditForm rent={rent()} onDone={vi.fn()} />)
        type("monthly_usd", "0")
        await submit()
        await waitFor(() => expect(state.patches).toEqual([]))
        expect(state.posts).toEqual([])
    })
    it("hook tartibi (rent bilan)", () => {
        render(<RentEditForm rent={rent()} onDone={vi.fn()} />)
        expect(state.log.slice(0, 5)).toEqual(["useQueryClient", "useModal:vehicle-rent-price", "usePatch", "usePost", "useDelete"])
    })
})
