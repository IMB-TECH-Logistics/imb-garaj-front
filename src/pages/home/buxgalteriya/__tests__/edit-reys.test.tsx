// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render } from "@testing-library/react"
import { afterEach, beforeAll, describe, expect, test, vi } from "vitest"
import {
    COMMON_DIRECTIONS,
    MANAGERS_RUNS,
    SETTINGS_SELECTABLE_CARGO_TYPE,
    SETTINGS_SELECTABLE_CLIENT,
    SETTINGS_SELECTABLE_REGION,
    VEHICLES,
} from "@/constants/api-endpoints"
import { useGlobalStore } from "@/store/global-store"
import EditReysModal from "../edit-reys"

let mode: "loading" | "data" | "empty" = "data"

const DATA: Record<string, unknown> = {
    [COMMON_DIRECTIONS]: { results: [{ id: 1, name: "A-B" }] },
    [SETTINGS_SELECTABLE_CLIENT]: [{ id: 1, name: "Mijoz 1" }],
    [VEHICLES]: { results: [{ id: 7, truck_number: "01A777AA", truck_type_name: "Fura" }] },
    [SETTINGS_SELECTABLE_REGION]: [{ id: 3, name: "Toshkent" }],
    [SETTINGS_SELECTABLE_CARGO_TYPE]: [{ id: 4, name: "Un" }],
}

vi.mock("@/hooks/useGet", () => ({
    useGet: (endpoint: string) => ({
        data: mode === "data" ? DATA[endpoint] : undefined,
        isLoading: mode === "loading",
    }),
}))
vi.mock("@/hooks/usePatch", () => ({
    usePatch: () => ({ mutate: vi.fn(), isPending: false }),
}))
vi.mock("@/hooks/useModal", () => ({
    useModal: () => ({ isOpen: false, openModal: vi.fn(), closeModal: vi.fn() }),
}))
vi.mock("react-i18next", () => ({
    useTranslation: () => ({ t: (k: string) => k }),
    initReactI18next: { type: "3rdParty", init: () => {} },
}))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("../tushum-list", () => ({
    default: ({ orderId }: { orderId: number }) => <div data-testid="tushum">tushum {orderId}</div>,
}))

beforeAll(() => {
    class RO {
        observe() {}
        unobserve() {}
        disconnect() {}
    }
    ;(globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = RO
    Element.prototype.scrollIntoView = () => {}
})
afterEach(() => {
    cleanup()
    useGlobalStore.getState().clearAll()
})

const CURRENT = {
    id: 55, client: 1, loading: 3, unloading: 3, cargo_type: 4, status: 2, type: 1,
    date: "2026-01-02", truck_number: "01A777AA", loading_name: "Toshkent",
    unloading_name: "Toshkent", cargo_type_name: "Un", external_id: "LG-1",
}

function snap(m: typeof mode, current: unknown) {
    mode = m
    if (current) useGlobalStore.getState().setData(MANAGERS_RUNS, current)
    const qc = new QueryClient()
    const { container } = render(
        <QueryClientProvider client={qc}>
            <EditReysModal />
        </QueryClientProvider>,
    )
    return container.innerHTML
}

describe("EditReysModal snapshot", () => {
    test("yuklanish", () => expect(snap("loading", CURRENT)).toMatchSnapshot())
    test("ma'lumot bilan (logistika buyurtmasi)", () => expect(snap("data", CURRENT)).toMatchSnapshot())
    test("ma'lumot bilan (garaj buyurtmasi)", () =>
        expect(snap("data", { ...CURRENT, external_id: "garaj:1" })).toMatchSnapshot())
    test("bo'sh", () => expect(snap("empty", null)).toMatchSnapshot())
})
