// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { withOtherStockIds } from "../utils"

// H22: /ombor?section=others — qatorlarda id yo'q edi, DataTable hammasiga bir xil key berardi.
const rows = [
    { tenant: 1, tenant_name: "A", product: 4, product_name: "Gayka", unit_name: "dona", is_serialized: false, qty_left: "20", avg_price: "100" },
    { tenant: 2, tenant_name: "B", product: 4, product_name: "Gayka", unit_name: "dona", is_serialized: false, qty_left: "7", avg_price: "110" },
    { tenant: 1, tenant_name: "A", product: 9, product_name: "Shina", unit_name: "dona", is_serialized: true, qty_left: "2", avg_price: null },
    { tenant: 1, tenant_name: "A", product: 9, product_name: "Shina", unit_name: "dona", is_serialized: true, qty_left: "1", avg_price: null },
]

vi.mock("react-i18next", async (orig) => ({ ...(await orig<typeof import("react-i18next")>()), useTranslation: () => ({ t: (k: string) => k }) }))
vi.mock("@tanstack/react-router", async (orig) => ({ ...(await orig<typeof import("@tanstack/react-router")>()), useSearch: () => ({}) }))
vi.mock("@/hooks/useGet", () => ({ useGet: () => ({ data: { results: rows, count: rows.length, total_pages: 1 }, isLoading: false }) }))
vi.mock("@/hooks/useModal", () => ({ useModal: () => ({ openModal: vi.fn(), closeModal: vi.fn() }) }))
vi.mock("@/constants/useUser", () => ({ useHasAction: () => false }))
vi.mock("@/components/as-params/combobox", () => ({ ParamCombobox: () => null }))
vi.mock("../transfer-modal", () => ({ default: () => null, TRANSFER_MODAL_KEY: "k" }))
vi.mock("@/components/ui/datatable", () => ({
    DataTable: (p: { data: { id?: string }[] | undefined }) => (
        <ul>{p.data?.map((r) => <li key={r.id}>{r.id}</li>)}</ul>
    ),
}))

import OtherStockSection from "../other-stock-section"

afterEach(cleanup)

describe("withOtherStockIds", () => {
    it("bir mahsulot bir necha omborda — id lar noyob va barqaror", () => {
        const ids = withOtherStockIds(rows)!.map((r) => r.id)
        expect(ids).toEqual(["1:4", "2:4", "1:9", "1:9#1"])
        expect(new Set(ids).size).toBe(ids.length)
        expect(withOtherStockIds(rows)!.map((r) => r.id)).toEqual(ids)
    })
    it("undefined ni o'zgartirmaydi", () => expect(withOtherStockIds(undefined)).toBeUndefined())
})

describe("OtherStockSection", () => {
    it("takror mahsulot bilan render: konsolda key ogohlantirishi yo'q, tartib o'sha", () => {
        const err = vi.spyOn(console, "error").mockImplementation(() => {})
        const { container } = render(<OtherStockSection />)
        const text = Array.from(container.querySelectorAll("li")).map((l) => l.textContent)
        expect(text).toEqual(["1:4", "2:4", "1:9", "1:9#1"])
        expect(err.mock.calls.filter((c) => String(c[0]).includes("same key"))).toEqual([])
        err.mockRestore()
    })
})
