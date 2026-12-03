// @vitest-environment jsdom
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

const state = vi.hoisted(() => ({
    last: undefined as unknown,
    pending: false,
    get: {} as Record<string, unknown>,
    calls: [] as { kind: string; url: string; body: unknown }[],
}))

vi.mock("react-i18next", async (orig) => ({ ...(await orig<object>()), useTranslation: () => ({ t: (k: string) => k }) }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("@tanstack/react-query", async (orig) => ({ ...(await orig<object>()), useQueryClient: () => ({ refetchQueries: vi.fn() }) }))
vi.mock("@tanstack/react-router", async (orig) => ({ ...(await orig<object>()), useParams: () => ({ parentId: "77" }) }))
vi.mock("@/hooks/useModal", () => ({ useModal: () => ({ closeModal: vi.fn() }) }))
vi.mock("@/store/global-store", () => ({
    useGlobalStore: () => ({ getData: () => state.last, clearKey: vi.fn() }),
}))
vi.mock("@/hooks/useGet", () => ({
    useGet: (key: string) => ({ data: state.get[key], refetch: vi.fn() }),
}))
vi.mock("@/hooks/usePost", () => ({
    usePost: () => ({
        mutate: (url: string, body: unknown) => { state.calls.push({ kind: "post", url, body }) },
        isPending: state.pending,
    }),
}))
vi.mock("@/hooks/usePatch", () => ({
    usePatch: () => ({
        mutate: (url: string, body: unknown) => { state.calls.push({ kind: "patch", url, body }) },
        isPending: false,
    }),
}))

import AddExpenses from "../expense"

const html = () => {
    const { container } = render(<AddExpenses />)
    return container.innerHTML.replace(/id="[^"]*"|aria-[a-z]+="[^"]*"|for="[^"]*"/g, "")
}
const full = {
    id: 9, loading: 1, unloading: 2, trip: 5, date: "2026-01-02", type: 1, client: 3, cargo_type: 4,
    incomes: [
        { payment_type: 1, amount: 1500.5 },
        { payment_type: 2, amount: 20 },
    ],
}
afterEach(() => { cleanup(); state.last = undefined; state.pending = false; state.get = {}; state.calls = [] })

describe("AddExpenses render", () => {
    it("bo'sh", () => { expect(html()).toMatchSnapshot() })
    it("yuklanish (pending)", () => { state.pending = true; expect(html()).toMatchSnapshot() })
    it("to'la (2 ta to'lov)", () => { state.last = full; expect(html()).toMatchSnapshot() })
})

describe("AddExpenses submit", () => {
    it("yangi: POST tanasi", async () => {
        state.last = { ...full, id: undefined }
        const { container } = render(<AddExpenses />)
        fireEvent.submit(container.querySelector("form")!)
        await waitFor(() => expect(state.calls.length).toBe(1))
        expect(state.calls).toMatchSnapshot()
    })
    it("tahrir: PATCH tanasi", async () => {
        state.last = full
        const { container } = render(<AddExpenses />)
        fireEvent.submit(container.querySelector("form")!)
        await waitFor(() => expect(state.calls.length).toBe(1))
        expect(state.calls).toMatchSnapshot()
    })
    it("bo'sh forma: yuborilmaydi", async () => {
        const { container } = render(<AddExpenses />)
        fireEvent.submit(container.querySelector("form")!)
        await new Promise((r) => setTimeout(r, 50))
        expect(state.calls).toEqual([])
    })
})
