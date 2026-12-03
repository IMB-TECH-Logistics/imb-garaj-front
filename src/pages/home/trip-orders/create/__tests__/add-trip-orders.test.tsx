// @vitest-environment jsdom
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
    MANAGERS_ORDERS,
    SETTINGS_SELECTABLE_CARGO_TYPE,
    SETTINGS_SELECTABLE_CLIENT,
    SETTINGS_SELECTABLE_DISTRICT,
    SETTINGS_SELECTABLE_PAYMENT_TYPE,
} from "@/constants/api-endpoints"
import { useGlobalStore } from "@/store/global-store"

// CLEAN-44 (H17): AddTripOrders bo'linishidan oldingi xulqni qotiruvchi snapshot + submit testi.
const state = vi.hoisted(() => ({
    lookups: {} as Record<string, unknown>,
    calls: [] as unknown[][],
    opts: [] as unknown[],
    pending: false,
    closeModal: vi.fn(),
    refetch: vi.fn(),
    toast: vi.fn(),
}))

vi.mock("@/hooks/useGet", () => ({
    useGet: (url: string) => ({ data: state.lookups[url], isLoading: !(url in state.lookups) }),
}))
vi.mock("@/hooks/usePost", () => ({
    usePost: (o: unknown) => {
        state.opts.push(o)
        return { mutate: (...a: unknown[]) => state.calls.push(["post", ...a]), isPending: state.pending }
    },
}))
vi.mock("@/hooks/usePatch", () => ({
    usePatch: () => ({ mutate: (...a: unknown[]) => state.calls.push(["patch", ...a]), isPending: false }),
}))
vi.mock("@/hooks/useModal", () => ({
    useModal: () => ({ isOpen: true, openModal: vi.fn(), closeModal: state.closeModal }),
}))
vi.mock("@tanstack/react-router", () => ({ useParams: () => ({ parentId: "55" }) }))
vi.mock("@tanstack/react-query", async (orig) => ({
    ...(await orig<typeof import("@tanstack/react-query")>()),
    useQueryClient: () => ({ refetchQueries: state.refetch }),
}))
vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => ({ t: (k: string, o?: Record<string, unknown>) => (o ? `${k}:${JSON.stringify(o)}` : k) }),
}))
vi.mock("sonner", () => ({ toast: { success: (m: string) => state.toast(m), error: vi.fn() } }))

import AddTripOrders from "../index"

const fill = () => {
    state.lookups[SETTINGS_SELECTABLE_DISTRICT] = [{ id: 10, name: "Toshkent" }, { id: 20, name: "Samarqand" }]
    state.lookups[SETTINGS_SELECTABLE_CLIENT] = [{ id: 7, name: "Mijoz A" }]
    state.lookups[SETTINGS_SELECTABLE_PAYMENT_TYPE] = [{ id: 1, name: "Naqd" }, { id: 2, name: "Plastik" }]
    state.lookups[SETTINGS_SELECTABLE_CARGO_TYPE] = [{ id: 30, name: "Un" }]
}
const setOrder = (o?: Record<string, unknown>) => useGlobalStore.setState({ dataMap: o ? { [MANAGERS_ORDERS]: o } : {} })
const clean = (s: string) => s.replace(/id="[^"]*"|aria-[a-z]+="[^"]*"|for="[^"]*"/g, "")
const order = {
    id: 5, loading: 10, unloading: 20, trip: 55, date: "2026-11-01", type: 1, client: 7, cargo_type: 30,
    incomes: [{ payment_type: 1, amount: 500000 }, { payment_type: 2, amount: 250000.5 }],
}

beforeEach(() => {
    for (const k of Object.keys(state.lookups)) delete state.lookups[k]
    Object.assign(state, { calls: [], opts: [], pending: false })
    state.closeModal.mockClear(); state.refetch.mockClear(); state.toast.mockClear()
})
afterEach(() => cleanup())

describe("AddTripOrders render", () => {
    it("yangi, lookup yo'q", () => { setOrder(); const { container } = render(<AddTripOrders />); expect(clean(container.innerHTML)).toMatchSnapshot() })
    it("yangi, lookup bilan", () => { fill(); setOrder(); const { container } = render(<AddTripOrders />); expect(clean(container.innerHTML)).toMatchSnapshot() })
    it("tahrir: 2 ta to'lov (o'chirish tugmalari)", () => { fill(); setOrder(order); const { container } = render(<AddTripOrders />); expect(clean(container.innerHTML)).toMatchSnapshot() })
    it("yuborilmoqda", () => { fill(); state.pending = true; setOrder(order); const { container } = render(<AddTripOrders />); expect(clean(container.innerHTML)).toMatchSnapshot() })
    it("to'lov qo'shish va o'chirish", () => {
        fill(); setOrder(order)
        const { container, getByText } = render(<AddTripOrders />)
        fireEvent.click(getByText("actions.add"))
        const afterAdd = clean(container.innerHTML)
        fireEvent.click(container.querySelector("button.absolute")!)
        expect([afterAdd, clean(container.innerHTML)]).toMatchSnapshot()
    })
})

describe("AddTripOrders SUBMIT", () => {
    it("tahrir: PATCH url va tana", async () => {
        fill(); setOrder(order)
        const { container } = render(<AddTripOrders />)
        fireEvent.submit(container.querySelector("form")!)
        await waitFor(() => expect(state.calls.length).toBe(1))
        expect(state.calls).toMatchSnapshot()
    })
    it("yangi: POST url va tana", async () => {
        fill(); setOrder({ ...order, id: undefined })
        const { container } = render(<AddTripOrders />)
        fireEvent.submit(container.querySelector("form")!)
        await waitFor(() => expect(state.calls.length).toBe(1))
        expect(state.calls).toMatchSnapshot()
    })
    it("noto'g'ri forma yuborilmaydi", async () => {
        fill(); setOrder()
        const { container } = render(<AddTripOrders />)
        fireEvent.submit(container.querySelector("form")!)
        await new Promise((r) => setTimeout(r, 50))
        expect(state.calls).toEqual([])
    })
    it("onSuccess: toast, yopish, refetch", () => {
        fill(); setOrder(order)
        render(<AddTripOrders />)
        ;(state.opts[0] as { onSuccess: () => void }).onSuccess()
        expect(state.toast).toHaveBeenCalledWith("toast.updated")
        expect(state.closeModal).toHaveBeenCalledTimes(1)
        expect(state.refetch).toHaveBeenCalledWith({ queryKey: [MANAGERS_ORDERS] })
        expect(useGlobalStore.getState().dataMap[MANAGERS_ORDERS]).toBeUndefined()
    })
})
