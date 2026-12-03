// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

const state = vi.hoisted(() => ({
    last: undefined as unknown,
    pending: false,
    get: {} as Record<string, unknown>,
}))

vi.mock("react-i18next", async (orig) => ({ ...(await orig<object>()), useTranslation: () => ({ t: (k: string) => k }) }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("@tanstack/react-query", async (orig) => ({ ...(await orig<object>()), useQueryClient: () => ({ refetchQueries: vi.fn() }) }))
vi.mock("@/hooks/useModal", () => ({ useModal: () => ({ closeModal: vi.fn() }) }))
vi.mock("@/store/global-store", () => ({
    useGlobalStore: () => ({ getData: () => state.last, setData: vi.fn() }),
}))
vi.mock("@/hooks/useGet", () => ({
    useGet: (key: string) => ({ data: state.get[key], refetch: vi.fn() }),
}))
vi.mock("@/hooks/usePost", () => ({ usePost: () => ({ mutate: vi.fn(), isPending: state.pending }) }))
vi.mock("@/hooks/usePatch", () => ({ usePatch: () => ({ mutate: vi.fn(), isPending: false }) }))
vi.mock("@/hooks/useDelete", () => ({ useDelete: () => ({ mutate: vi.fn(), isPending: false }) }))

import AddExpenseModal from "../add-expense-modal"
import { MANAGERS_TRIPS, VEHICLES } from "@/constants/api-endpoints"

const html = () => {
    const { container } = render(<AddExpenseModal stationId={3} />)
    return container.innerHTML.replace(/id="[^"]*"|aria-[a-z]+="[^"]*"|for="[^"]*"/g, "")
}
afterEach(() => { cleanup(); state.last = undefined; state.pending = false; state.get = {} })

describe("AddExpenseModal render", () => {
    it("bo'sh", () => { expect(html()).toMatchSnapshot() })
    it("yuklanish (pending)", () => { state.pending = true; expect(html()).toMatchSnapshot() })
    it("metan mashina tanlangan (oxirgi), reyslar bilan", () => {
        state.last = { vehicle: 1, other_vehicle: "", isOther: false }
        state.get = {
            [VEHICLES]: { results: [{ id: 1, truck_number: "01A", fuel: "methane" }, { id: 2, truck_number: "02B", fuel: "diesel" }] },
            [MANAGERS_TRIPS]: { results: [{ id: 5, start: "2026-01-02", driver_name: "Ali" }] },
        }
        expect(html()).toMatchSnapshot()
    })
    it("dizel mashina tanlangan", () => {
        state.last = { vehicle: 2, other_vehicle: "", isOther: false }
        state.get = { [VEHICLES]: { results: [{ id: 2, truck_number: "02B", fuel: "diesel" }] } }
        expect(html()).toMatchSnapshot()
    })
})
