// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// G-108: "Ha, qaytardim" (kassadan chiqim) faqat kassaga chiqim yozish ruxsati (kassa_cashier_control) borga.
const state = vi.hoisted(() => ({
    canRefund: true,
    actionAsked: [] as unknown[],
    sales: [] as unknown[],
    deletes: [] as unknown[][],
}))

vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => ({ t: (k: string) => k }),
}))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("@/constants/useUser", () => ({
    useHasAction: (k: unknown) => {
        state.actionAsked.push(k)
        return state.canRefund
    },
}))
vi.mock("@/hooks/useGet", () => ({ useGet: () => ({ data: state.sales }) }))
vi.mock("@/hooks/useModal", () => ({ useModal: () => ({ isOpen: true, closeModal: vi.fn(), openModal: vi.fn() }) }))
vi.mock("@/services/axios-instance", () => ({
    default: {
        delete: (...a: unknown[]) => {
            state.deletes.push(a)
            return Promise.resolve({})
        },
    },
}))
vi.mock("../api", () => ({
    KONTRAGENT_SALES: "kontragent/sales",
    num: (v: unknown) => Number(v ?? 0),
    amountText: (v: number) => String(v),
    onApiError: () => () => undefined,
    useRefreshFinance: () => () => undefined,
}))
vi.mock("@/components/custom/modal", () => ({ default: (p: { children: ReactNode }) => <section>{p.children}</section> }))
vi.mock("@/components/ui/dialog", () => ({
    DialogHeader: (p: { children: ReactNode }) => <header>{p.children}</header>,
    DialogTitle: (p: { children: ReactNode }) => <h2>{p.children}</h2>,
    DialogDescription: (p: { children: ReactNode }) => <p>{p.children}</p>,
    DialogFooter: (p: { children: ReactNode }) => <footer>{p.children}</footer>,
}))

import { SaleDeleteModal } from "../sale-delete"

describe("SaleDeleteModal (G-108)", () => {
    beforeEach(() => {
        state.canRefund = true
        state.actionAsked = []
        state.deletes = []
        state.sales = [{ id: 7, paid: "3000000" }]
    })
    afterEach(cleanup)

    it("kassa ruxsati bor: Ha va Yo'q ikkalasi ko'rinadi, ruxsat kodi kassa_cashier_control", () => {
        render(<SaleDeleteModal saleId={7} />)
        expect(screen.getByText("wh.sale.refund_yes")).toBeTruthy()
        expect(screen.getByText("wh.sale.refund_no")).toBeTruthy()
        expect(screen.queryByText("wh.sale.refund_no_permission")).toBeNull()
        expect(state.actionAsked).toContain("kassa_cashier_control")
    })

    it("kassa ruxsati yo'q: faqat Yo'q ko'rinadi va refund=false yuboriladi", () => {
        state.canRefund = false
        render(<SaleDeleteModal saleId={7} />)
        expect(screen.queryByText("wh.sale.refund_yes")).toBeNull()
        expect(screen.getByText("wh.sale.refund_no_permission")).toBeTruthy()
        fireEvent.click(screen.getByText("wh.sale.refund_no"))
        expect(state.deletes).toEqual([["/kontragent/sales/7/", { params: { refund: false } }]])
    })

    it("to'lovsiz sotuv: ruxsatdan qat'i nazar oddiy o'chirish", () => {
        state.canRefund = false
        state.sales = [{ id: 7, paid: 0 }]
        render(<SaleDeleteModal saleId={7} />)
        expect(screen.queryByText("wh.sale.refund_no_permission")).toBeNull()
        fireEvent.click(screen.getByText("actions.delete"))
        expect(state.deletes).toEqual([["/kontragent/sales/7/", { params: undefined }]])
    })
})
