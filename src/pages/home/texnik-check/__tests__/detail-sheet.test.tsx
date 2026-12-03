// @vitest-environment jsdom
import { cleanup, fireEvent, render } from "@testing-library/react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"

vi.mock("react-i18next", () => ({
    initReactI18next: { type: "3rdParty", init: () => {} },
    useTranslation: () => ({
        t: (k: string, o?: Record<string, unknown>) => (o ? `${k}|${JSON.stringify(o)}` : k),
    }),
}))
vi.mock("date-fns", async (orig) => {
    const real = await orig<typeof import("date-fns")>()
    return { ...real, differenceInCalendarDays: (a: Date) => (a.getFullYear() < 2026 ? -3 : a.getFullYear() === 2026 ? 10 : 90) }
})

import ExpenseDetailSheet from "../detail-sheet"
import type { VehicleExpenseRow } from "../cols"

const item = (id: number, over: object = {}) => ({
    id, lot: 1, product: 1, product_name: `Mahsulot ${id}`, lot_number: `L-${id}`, expires_at: "2026-12-20",
    quantity: "2.000", unit_price: "1500", total: "3000", unit_name: "dona", ...over,
})
const base: VehicleExpenseRow = {
    id: 1, vehicle: 2, vehicle_name: "01A123BC", category: 3, category_name: "Kassa xarajat", category_code: "other",
    date: "2026-11-15", lifespan: "", comment: "izoh", amount: "50000", warehouse_total: null, items: [],
    executor: 4, executor_name: "Ali", created: "2026-11-15",
}
const wh: VehicleExpenseRow = {
    ...base, category_code: "technical_inspection", warehouse_total: "6000",
    items: [item(1), item(2, { factory_number: "F-9", odometer: 1200, expires_at: "2020-01-01" }), item(3, { expires_at: null })],
}
const full: VehicleExpenseRow = {
    ...wh, services: [{ id: 5, comment: "Usta", amount: "20000" }], services_total: "20000", payment_status: 10,
}

beforeAll(() => {
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} })
})
afterEach(cleanup)

const snap = (row: VehicleExpenseRow | null, extra: Record<string, unknown> = {}) => {
    render(<ExpenseDetailSheet row={row} onClose={() => {}} {...extra} />)
    expect(document.body.innerHTML).toMatchSnapshot()
}

describe("ExpenseDetailSheet render snapshot", () => {
    it("yopiq (row null)", () => snap(null))
    it("oddiy xarajat", () => snap(base))
    it("oddiy, bo'sh maydonlar", () => snap({ ...base, vehicle_name: "", executor_name: null, comment: "", amount: null }))
    it("ombor, faqat mahsulot", () => snap(wh))
    it("ombor, bo'sh", () => snap({ ...wh, items: [] }))
    it("ombor, mahsulot + xizmat + to'lov", () => snap(full))
    it("ombor, xizmat to'lov holatisiz", () => snap({ ...full, payment_status: null, items: [] }))
    it("to'lov holati -10", () => snap({ ...full, payment_status: -10 }))
    it("tugmalar", () => snap(full, { onEdit: () => {}, onDelete: () => {} }))
    it("tugma callbacklar", () => {
        const onClose = vi.fn(), onEdit = vi.fn(), onDelete = vi.fn()
        const { getByText } = render(<ExpenseDetailSheet row={full} onClose={onClose} onEdit={onEdit} onDelete={onDelete} />)
        fireEvent.click(getByText("actions.edit"))
        fireEvent.click(getByText("actions.delete"))
        fireEvent.click(getByText("actions.close"))
        expect(onEdit).toHaveBeenCalledWith(full)
        expect(onDelete).toHaveBeenCalledWith(full)
        expect(onClose).toHaveBeenCalled()
    })
})
