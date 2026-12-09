// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react"
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

beforeAll(() => {
    vi.useFakeTimers({ toFake: ["Date"] })
    vi.setSystemTime(new Date("2026-12-07T09:00:00+05:00"))
})
afterAll(() => {
    vi.useRealTimers()
})
import {
    COMMON_DIRECTIONS,
    MANAGERS_ORDERS,
    MANAGERS_TRIPS,
    MANAGERS_VEHICLES,
    SETTINGS_CARGO_TYPE,
    SETTINGS_DRIVERS,
    SETTINGS_SELECTABLE_CLIENT,
    SETTINTS_PAYMENT_TYPE,
} from "@/constants/api-endpoints"
import { useGlobalStore } from "@/store/global-store"

// CLEAN-44 (H8): AddTripOrders bo'linishidan oldingi xulqni qotiruvchi render snapshot.
const lookups: Record<string, unknown> = {}

vi.mock("@/hooks/useGet", () => ({
    useGet: (url: string) => {
        const key = Object.keys(lookups).find((k) => url === k || url.startsWith(`${k}/`))
        return { data: key ? lookups[key] : undefined, isLoading: !key }
    },
}))
vi.mock("@/hooks/usePost", () => ({ usePost: () => ({ mutate: vi.fn(), isPending: false }) }))
vi.mock("@/hooks/usePatch", () => ({ usePatch: () => ({ mutate: vi.fn(), isPending: false }) }))
vi.mock("@/hooks/useModal", () => ({
    useModal: () => ({ isOpen: true, openModal: vi.fn(), closeModal: vi.fn() }),
}))
vi.mock("@tanstack/react-router", () => ({ useParams: () => ({ id: "55" }) }))
vi.mock("@tanstack/react-query", async (orig) => ({
    ...(await orig<typeof import("@tanstack/react-query")>()),
    useQueryClient: () => ({ refetchQueries: vi.fn(), invalidateQueries: vi.fn() }),
}))
vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => ({ t: (k: string) => k, i18n: { language: "uz" } }),
}))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
// G-104: oylik ko'rish ruxsati — snapshotlar ruxsatli holatda (avvalgi xulq); ruxsatsiz holat alohida testda
const salaryAccess = vi.hoisted(() => ({ see: true }))
vi.mock("@/constants/useUser", async (orig) => {
    const mod = await orig<typeof import("@/constants/useUser")>()
    return {
        ...mod,
        useHasAction: (a: Parameters<typeof mod.useHasAction>[0]) =>
            a === "driver_salary_amounts_view" ? salaryAccess.see : mod.useHasAction(a),
    }
})

import AddTripOrders from "../create-reys"

const fillLookups = () => {
    lookups[COMMON_DIRECTIONS] = {
        results: [{ id: 1, load: 10, unload: 20, cargo_type: 30, load_name: "Toshkent", unload_name: "Samarqand", cargo_type_name: "Un", price: 1000, client: 7 }],
    }
    lookups[SETTINTS_PAYMENT_TYPE] = { results: [{ id: 1, name: "Naqd" }, { id: 2, name: "Plastik" }] }
    lookups[SETTINGS_SELECTABLE_CLIENT] = [{ id: 7, name: "Mijoz A" }]
    lookups[SETTINGS_CARGO_TYPE] = { results: [{ id: 30, name: "Un" }] }
    lookups[MANAGERS_TRIPS] = { driver: 3, vehicle: 9 }
    lookups[SETTINGS_DRIVERS] = { results: [{ id: 3, first_name: "Ali", last_name: "Valiyev" }] }
    lookups[MANAGERS_VEHICLES] = { results: [{ id: 9, trailer_number: "T-100" }] }
}

const setOrder = (o: Record<string, unknown> | undefined) => {
    useGlobalStore.setState({ dataMap: o ? { [MANAGERS_ORDERS]: o } : {} })
}

describe("AddTripOrders render snapshot", () => {
    beforeEach(() => {
        for (const k of Object.keys(lookups)) delete lookups[k]
    })
    afterEach(() => cleanup())

    it("yuklanish (lookup yo'q, yangi reys)", () => {
        setOrder(undefined)
        const { container } = render(<AddTripOrders />)
        expect(container.innerHTML).toMatchSnapshot()
    })
    it("ma'lumot bilan (yangi reys)", () => {
        fillLookups()
        setOrder(undefined)
        const { container } = render(<AddTripOrders />)
        expect(container.innerHTML).toMatchSnapshot()
    })
    it("tahrir: mavjud buyurtma", () => {
        fillLookups()
        setOrder({ id: 5, loading: 10, unloading: 20, cargo_type: 30, direction: 1, client: 7, date: "2026-11-01", status: 1, activity: 1, driver: 3, trailer_number: "T-100", salary_amount: 150000, images: [{ id: 1, image: "/a.jpg" }] })
        const { container } = render(<AddTripOrders />)
        expect(container.innerHTML).toMatchSnapshot()
    })
    it("naqd buyurtma (incomes bilan)", () => {
        fillLookups()
        setOrder({ id: 6, date: "2026-11-02", status: 0, activity: 1, incomes: [{ payment_type: 1, amount: "500000", cash_receiver: "driver" }] })
        const { container } = render(<AddTripOrders />)
        expect(container.innerHTML).toMatchSnapshot()
    })
    it("qoralama (status -1) va logistika buyurtmasi", () => {
        fillLookups()
        setOrder({ id: 7, status: -1, activity: 1, external_id: "ext-1", loading: 10, unloading: 20, cargo_type: 30, direction: 1, client: 7, date: "2026-11-03" })
        const { container } = render(<AddTripOrders />)
        expect(container.innerHTML).toMatchSnapshot()
    })
    it("shahar faoliyati (activity 4) va bo'sh", () => {
        setOrder({ id: 8, activity: 4, status: 0, date: "2026-11-04" })
        const { container } = render(<AddTripOrders />)
        expect(container.innerHTML).toMatchSnapshot()
    })
    it("G-104: ruxsatsizga mavjud prastoy tahririda oylik maydoni ko'rsatilmaydi", () => {
        setOrder({ id: 8, activity: 4, status: 0, date: "2026-11-04" })
        salaryAccess.see = true
        const shown = render(<AddTripOrders />)
        expect(shown.container.innerHTML).toContain("trips.create_reys.idle_fee")
        cleanup()
        salaryAccess.see = false
        const hidden = render(<AddTripOrders />)
        expect(hidden.container.innerHTML).not.toContain("trips.create_reys.idle_fee")
        salaryAccess.see = true
    })
})
