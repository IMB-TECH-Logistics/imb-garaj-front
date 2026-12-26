// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const state = vi.hoisted(() => ({ owner: true, control: true, opened: [] as string[], modal: [] as unknown[] }))

vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => ({ t: (k: string) => k }),
}))
vi.mock("@tanstack/react-router", () => ({ useSearch: () => ({}) }))
vi.mock("@/hooks/useGet", () => ({
    useGet: (url: string) => ({
        data: url === "warehouse/fuel-reserve/" ?
            { products: [{ id: 89, name: "Salyarka", unit: "Litr", qty_left: "1500", avg_price: "13000", value: "19500000" }], total_qty: "1500", total_value: "19500000" }
        :   undefined,
    }),
}))
vi.mock("@/hooks/useModal", () => ({ useModal: (k: string) => ({ openModal: () => state.opened.push(k) }) }))
vi.mock("@/constants/useUser", () => ({ useWarehouseOwner: () => state.owner, useHasAction: () => state.control }))
vi.mock("@/components/ui/datatable", () => ({ DataTable: (p: { head: ReactNode }) => <div>{p.head}</div> }))
vi.mock("@/components/as-params/combobox", () => ({ ParamCombobox: () => null }))
vi.mock("@/components/as-params/date-picker-range", () => ({ default: () => null }))
vi.mock("../receipt-modal", () => ({
    RECEIPT_MODAL_KEY: "wh-receipt",
    default: (p: unknown) => { state.modal.push(p); return null },
}))

import FuelReserve from "../fuel-reserve"

beforeEach(() => Object.assign(state, { owner: true, control: true, opened: [], modal: [] }))
afterEach(cleanup)

describe("Yoqilg'i zaxirasi", () => {
    it("jami miqdor va qiymat matn bo'lib chiqadi", () => {
        const { container } = render(<FuelReserve />)
        const text = (container.textContent ?? "").replace(/\s/g, "")
        expect(text).not.toContain("[object")
        expect(text).toContain("1500Litr")
        expect(text).toContain("19500000page.som")
    })

    it("kirim tugmasi oynani solyarka bilan ochadi", () => {
        render(<FuelReserve />)
        fireEvent.click(screen.getByRole("button", { name: "wh.receipt.title" }))
        expect(state.opened).toEqual(["wh-receipt"])
        expect(state.modal.at(-1)).toEqual({ initialProduct: 89 })
    })

    it.each([[false, true], [true, false]])("egasi=%s, ruxsat=%s bo'lsa tugma yo'q", (owner, control) => {
        Object.assign(state, { owner, control })
        render(<FuelReserve />)
        expect(screen.queryByRole("button")).toBeNull()
        expect(state.modal).toEqual([])
    })
})
