// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

const state = vi.hoisted(() => ({
    editItem: undefined as unknown,
    disabledModules: [] as string[],
    pending: false,
    get: {} as Record<string, unknown>,
}))

vi.mock("react-i18next", async (orig) => ({ ...(await orig<object>()), useTranslation: () => ({ t: (k: string) => k }) }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("@tanstack/react-query", async (orig) => ({ ...(await orig<object>()), useQueryClient: () => ({ invalidateQueries: vi.fn() }) }))
vi.mock("@/hooks/useModal", () => ({ useModal: () => ({ closeModal: vi.fn() }) }))
vi.mock("@/store/global-store", () => ({
    useGlobalStore: () => ({ getData: () => state.editItem, clearKey: vi.fn() }),
}))
vi.mock("@/constants/useUser", () => ({
    useUser: () => ({ data: { disabled_modules: state.disabledModules } }),
}))
vi.mock("@/hooks/useGet", () => ({
    useGet: (key: string) => ({ data: state.get[key], isLoading: false }),
}))
vi.mock("@/hooks/usePost", () => ({ usePost: () => ({ mutate: vi.fn(), isPending: state.pending }) }))
vi.mock("@/hooks/usePatch", () => ({ usePatch: () => ({ mutate: vi.fn(), isPending: false }) }))
vi.mock("../petrol-station-field", () => ({ PetrolStationField: () => <div data-testid="station" /> }))

import { AddFinanceForm } from "../add-finance-form"
import { MANAGERS_ORDERS, SETTINTS_PAYMENT_TYPE, SETTINGS_REGIONS, DRIVER_SALARIES } from "@/constants/api-endpoints"

const base = {
    type: "xarajat" as const, categoryName: "x", isFuel: false, tripId: 5,
    selectedCategoryId: 1, selectedCategoryCode: null as string | null, action: -1 as const,
}
const html = (p: Parameters<typeof AddFinanceForm>[0]) => {
    const { container } = render(<AddFinanceForm {...p} />)
    return container.innerHTML.replace(/id="[^"]*"|aria-[a-z]+="[^"]*"|for="[^"]*"/g, "")
}
afterEach(() => { cleanup(); state.editItem = undefined; state.disabledModules = []; state.pending = false; state.get = {} })

describe("AddFinanceForm render", () => {
    it("bo'sh (ma'lumotsiz) xarajat", () => { expect(html(base)).toMatchSnapshot() })
    it("yuklanish (pending)", () => { state.pending = true; expect(html(base)).toMatchSnapshot() })
    it("tushum buyurtma kategoriyasi, ma'lumot bilan", () => {
        state.get = {
            [SETTINTS_PAYMENT_TYPE]: { results: [{ id: 1, name: "Naqd", method: 1 }, { id: 2, name: "Karta", method: 3 }] },
            [MANAGERS_ORDERS]: { results: [{ id: 9, loading: 1, unloading: 2, loading_name: "A", unloading_name: "B", date: "2026-01-02" }] },
        }
        expect(html({ ...base, type: "tushum", selectedCategoryCode: "order", action: 1, defaultPaymentMethod: 3 })).toMatchSnapshot()
    })
    it("yoqilg'i + stansiya", () => { expect(html({ ...base, isFuel: true })).toMatchSnapshot() })
    it("yoqilg'i, zapravka moduli o'chiq", () => {
        state.disabledModules = ["settings_petrol_stations"]
        expect(html({ ...base, isFuel: true })).toMatchSnapshot()
    })
    it("oylik (salary) bloki", () => {
        state.get = {
            [SETTINGS_REGIONS]: { results: [{ id: 1, name: "Toshkent" }] },
            [DRIVER_SALARIES]: { results: [{ current_amount: { amount: 500 } }] },
            [SETTINTS_PAYMENT_TYPE]: { results: [{ id: 1, name: "Naqd", method: 1 }, { id: 2, name: "Karta", method: 3 }] },
        }
        expect(html({ ...base, selectedCategoryCode: "salary" })).toMatchSnapshot()
    })
    it("tahrir rejimi", () => {
        state.editItem = { id: 7, amount: "1000", comment: "izoh", payment_type: 1 }
        expect(html(base)).toMatchSnapshot()
    })
})
