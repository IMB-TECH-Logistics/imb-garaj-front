// @vitest-environment jsdom
import { act, cleanup, fireEvent, render } from "@testing-library/react"
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest"

beforeAll(() => {
    vi.useFakeTimers({ toFake: ["Date"] })
    vi.setSystemTime(new Date("2026-12-03T09:00:00+05:00"))
})
afterAll(() => {
    vi.useRealTimers()
})

const state = vi.hoisted(() => ({
    item: undefined as unknown,
    user: undefined as unknown,
    get: undefined as unknown,
    loading: false,
    kassa: undefined as unknown,
    calls: [] as unknown[],
}))

vi.mock("react-i18next", async (orig) => ({ ...(await orig<object>()), useTranslation: () => ({ t: (k: string) => k }) }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("@tanstack/react-query", async (orig) => ({ ...(await orig<object>()), useQueryClient: () => ({ invalidateQueries: vi.fn() }) }))
vi.mock("@tanstack/react-router", () => ({
    useParams: () => ({ id: "7" }),
    useNavigate: () => vi.fn(),
}))
vi.mock("@/hooks/useModal", () => ({ useModal: () => ({ closeModal: vi.fn() }) }))
vi.mock("@/store/global-store", () => ({ useGlobalStore: () => ({ getData: () => state.item }) }))
vi.mock("@/constants/useUser", () => ({ useUser: () => ({ data: state.user }) }))
vi.mock("@/hooks/useGet", () => ({ useGet: () => ({ data: state.get, isLoading: state.loading }) }))
vi.mock("@/hooks/usePatch", () => ({
    usePatch: () => ({
        mutateAsync: (url: string, body: FormData) => {
            state.calls.push({ patch: url, body: Object.fromEntries(Array.from(body.entries()).map(([k, v]) => [k, v instanceof File ? `File:${v.name}` : v])) })
            return Promise.resolve({})
        },
    }),
}))
vi.mock("@/hooks/usePost", () => ({
    usePost: () => ({
        mutateAsync: (url: string, body: unknown) => {
            state.calls.push({ post: url, body })
            return Promise.resolve({ status: "yopildi" })
        },
    }),
}))
vi.mock("../kassa-close-section", async () => {
    const React = await import("react")
    return {
        default: function KassaMock({ tech, onChange }: { tech: React.ReactNode; onChange: (k: unknown) => void }) {
            React.useEffect(() => { onChange(state.kassa) }, [onChange])
            return <div data-testid="kassa">{tech}</div>
        },
    }
})

import FinishManagerTrips from "../finished"

const item = { id: 5, driver: 3, driver_name: "Ali", start: "2020-01-01", start_mileage: 100, end_mileage: 250, end_fuel: 10, end: "2026-01-02", fuel_type: "methane" }
const html = () => {
    const { container } = render(<FinishManagerTrips />)
    return container.innerHTML.replace(/id="[^"]*"|aria-[a-z]+="[^"]*"|for="[^"]*"|:r[0-9a-z]+:/g, "")
}
afterEach(() => {
    cleanup()
    state.item = undefined; state.user = undefined; state.get = undefined; state.loading = false; state.kassa = undefined; state.calls = []
})

describe("FinishManagerTrips render", () => {
    it("bo'sh", () => { expect(html()).toMatchSnapshot() })
    it("reys, hammasi to'langan", () => {
        state.item = item
        state.get = [{ id: 1, salary_given: true }]
        expect(html()).toMatchSnapshot()
    })
    it("to'lanmagan maosh bor", () => {
        state.item = item
        state.get = [{ id: 1, salary_given: true }, { id: 2, salary_given: false }]
        expect(html()).toMatchSnapshot()
    })
    it("yuklanish", () => {
        state.item = item
        state.loading = true
        expect(html()).toMatchSnapshot()
    })
    it("kassa v2", () => {
        state.item = item
        state.user = { kassa_mode: "driver_cash", kassa_version: 2 }
        state.kassa = { ready: true, settle: true, salaries: [], expenses: [] }
        expect(html()).toMatchSnapshot()
    })
})

describe("FinishManagerTrips submit", () => {
    it("oddiy saqlash: PATCH tanasi", async () => {
        state.item = item
        state.get = [{ id: 1, salary_given: true }]
        const { container } = render(<FinishManagerTrips />)
        await act(async () => { fireEvent.submit(container.querySelector("form")!) })
        await act(async () => { await Promise.resolve() })
        expect(state.calls).toMatchSnapshot()
    })
    it("kassa v2: PATCH + yopish POST tanasi", async () => {
        state.item = item
        state.user = { kassa_mode: "driver_cash", kassa_version: 2 }
        state.kassa = { ready: true, settle: true, salaries: [{ a: 1 }], expenses: [{ b: 2 }] }
        const { container } = render(<FinishManagerTrips />)
        await act(async () => { fireEvent.submit(container.querySelector("form")!) })
        await act(async () => { await Promise.resolve() })
        expect(state.calls).toMatchSnapshot()
    })
})
