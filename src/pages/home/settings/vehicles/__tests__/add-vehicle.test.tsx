// @vitest-environment jsdom
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

const state = vi.hoisted(() => ({
    last: undefined as unknown,
    pending: false,
    get: {} as Record<string, unknown>,
    calls: [] as { kind: string; url: string; body: Record<string, unknown> }[],
}))

const toObj = (fd: unknown): Record<string, unknown> => {
    const out: Record<string, unknown> = {}
    if (fd instanceof FormData) fd.forEach((v, k) => { out[k] = v })
    return out
}

vi.mock("react-i18next", async (orig) => ({ ...(await orig<object>()), useTranslation: () => ({ t: (k: string) => k }) }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("@tanstack/react-query", async (orig) => ({ ...(await orig<object>()), useQueryClient: () => ({ refetchQueries: vi.fn() }) }))
vi.mock("@/hooks/useModal", () => ({ useModal: () => ({ closeModal: vi.fn() }) }))
vi.mock("@/store/global-store", () => ({
    useGlobalStore: () => ({ getData: () => state.last, clearKey: vi.fn() }),
}))
vi.mock("@/hooks/useGet", () => ({
    useGet: (key: string) => ({ data: state.get[key], refetch: vi.fn() }),
}))
vi.mock("@/hooks/usePost", () => ({
    usePost: () => ({
        mutate: (url: string, body: unknown) => { state.calls.push({ kind: "post", url, body: toObj(body) }) },
        isPending: state.pending,
    }),
}))
vi.mock("@/hooks/usePatch", () => ({
    usePatch: () => ({
        mutate: (url: string, body: unknown) => { state.calls.push({ kind: "patch", url, body: toObj(body) }) },
        isPending: false,
    }),
}))

import AddVehicleSettingsModal from "../add-vehicle"
import { SETTINGS_DRIVERS, SETTINGS_SELECTABLE_USERS, SETTINGS_VEHICLE_TYPE } from "@/constants/api-endpoints"

const strip = (s: string) => s.replace(/id="[^"]*"|aria-[a-z]+="[^"]*"|for="[^"]*"/g, "")
const html = () => {
    const { container } = render(<AddVehicleSettingsModal />)
    return strip(container.innerHTML)
}
const lists = () => {
    state.get = {
        [SETTINGS_VEHICLE_TYPE]: { results: [{ id: 1, name: "Tent", type: "truck" }, { id: 2, name: "Volvo", type: "model" }] },
        [SETTINGS_DRIVERS]: { results: [{ id: 4, first_name: "Ali", last_name: "V" }] },
        [SETTINGS_SELECTABLE_USERS]: [{ id: 9, first_name: "Vali", last_name: "K" }, { id: 10, first_name: null, last_name: null }],
    }
}
afterEach(() => { cleanup(); state.last = undefined; state.pending = false; state.get = {}; state.calls = [] })

describe("AddVehicleSettingsModal render", () => {
    it("bo'sh", () => { expect(html()).toMatchSnapshot() })
    it("yuklanish (pending)", () => { state.pending = true; expect(html()).toMatchSnapshot() })
    it("ro'yxatlar bilan", () => { lists(); expect(html()).toMatchSnapshot() })
    it("dizel tahrirlash", () => {
        lists()
        state.last = { id: 7, truck_number: "01A", truck_type: 1, fuel: "diesel", consumption: 30 }
        expect(html()).toMatchSnapshot()
    })
})

describe("AddVehicleSettingsModal submit", () => {
    it("yangi: POST tanasi", async () => {
        lists()
        state.last = { truck_number: "01A123", truck_type: 1, fuel: "methane", year: 2020, stir: "123456789", registered_date: "2024-03-05", truck_front: "x", license_back: "y", driver: "", owner: null }
        const { container } = render(<AddVehicleSettingsModal />)
        fireEvent.submit(container.querySelector("form")!)
        await waitFor(() => expect(state.calls.length).toBe(1))
        expect(state.calls[0]).toMatchSnapshot()
    })
    it("tahrir: PATCH tanasi", async () => {
        lists()
        state.last = { id: 7, truck_number: "01A", truck_type: 1, truck_model: 2, fuel: "diesel", consumption: 30.5, status: 3, driver: 4, owner: 9, truck_passport: "AB1" }
        const { container } = render(<AddVehicleSettingsModal />)
        fireEvent.submit(container.querySelector("form")!)
        await waitFor(() => expect(state.calls.length).toBe(1))
        expect(state.calls[0]).toMatchSnapshot()
    })
    it("majburiy maydon yo'q: yuborilmaydi", async () => {
        const { container } = render(<AddVehicleSettingsModal />)
        fireEvent.submit(container.querySelector("form")!)
        await new Promise((r) => setTimeout(r, 50))
        expect(state.calls).toEqual([])
    })
})
