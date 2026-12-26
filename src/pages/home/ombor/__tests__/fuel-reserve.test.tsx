// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const state = vi.hoisted(() => ({ owner: true, control: true, opened: [] as string[], modal: [] as unknown[], urls: [] as string[] }))

vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => ({ t: (k: string) => k }),
}))
vi.mock("@tanstack/react-router", () => ({ useSearch: () => ({}) }))
vi.mock("@/lib/tenant-scope", () => ({
    useTenantRequest: () => ({ scope: undefined, pending: false }),
    withReadTenant: (_: unknown, config: unknown) => config,
}))
// Server kabi: manzil aynan mos kelmasa ("//" ham) 404.
vi.mock("@/services/axios-instance", () => ({
    default: {
        get: (url: string) => {
            state.urls.push(url)
            const data = API[url]
            return data ? Promise.resolve({ data }) : Promise.reject(new Error(`404 ${url}`))
        },
    },
}))
vi.mock("@/hooks/useModal", () => ({ useModal: (k: string) => ({ openModal: () => state.opened.push(k) }) }))
vi.mock("@/constants/useUser", () => ({ useWarehouseOwner: () => state.owner, useHasAction: () => state.control }))
vi.mock("@/components/ui/datatable", () => ({
    DataTable: (p: { head: ReactNode; data?: unknown[] }) => <div data-rows={p.data?.length}>{p.head}</div>,
}))
vi.mock("@/components/as-params/combobox", () => ({ ParamCombobox: () => null }))
vi.mock("@/components/as-params/date-picker-range", () => ({ default: () => null }))
vi.mock("../receipt-modal", () => ({
    RECEIPT_MODAL_KEY: "wh-receipt",
    default: (p: unknown) => { state.modal.push(p); return null },
}))

import FuelReserve from "../fuel-reserve"

const API: Record<string, unknown> = {
    "/warehouse/fuel-reserve/": {
        products: [{ id: 89, name: "Salyarka", unit: "Litr", qty_left: "1500.00", avg_price: "13000.00", value: "19500000.00" }],
        total_qty: "1500.00",
        total_value: "19500000.00",
    },
    "/warehouse/fuel-reserve/moves/": {
        count: 2,
        total_pages: 1,
        results: [{ id: "k1" }, { id: "c1" }],
        summary: { kirim_qty: "1900.00", chiqim_qty: "400.00", by_vehicle: [] },
    },
    "/selectable/vehicle/": [],
}

const mount = () =>
    render(
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
            <FuelReserve />
        </QueryClientProvider>,
    )

beforeEach(() => Object.assign(state, { owner: true, control: true, opened: [], modal: [], urls: [] }))
afterEach(cleanup)

describe("Yoqilg'i zaxirasi", () => {
    it("qoldiq, jami va harakatlar serverdan kelib chiqadi", async () => {
        const { container } = mount()
        await waitFor(() => expect(container.querySelector('[data-rows="2"]')).not.toBeNull())
        await waitFor(() => expect(container.querySelector('[data-rows="1"]')).not.toBeNull())
        expect(state.urls.filter((u) => !API[u])).toEqual([])
        const text = (container.textContent ?? "").replace(/\s/g, "")
        expect(text).not.toContain("[object")
        expect(text).toContain("1500Litr")
        expect(text).toContain("19500000page.som")
        expect(text).toContain("wh.fuel.kirim:1900Litr")
    })

    it("kirim tugmasi oynani solyarka bilan ochadi", async () => {
        mount()
        await waitFor(() => expect(state.modal.at(-1)).toEqual({ initialProduct: 89 }))
        fireEvent.click(screen.getByRole("button", { name: "wh.receipt.title" }))
        expect(state.opened).toEqual(["wh-receipt"])
    })

    it.each([[false, true], [true, false]])("egasi=%s, ruxsat=%s bo'lsa tugma yo'q", (owner, control) => {
        Object.assign(state, { owner, control })
        mount()
        expect(screen.queryByRole("button")).toBeNull()
        expect(state.modal).toEqual([])
    })
})
