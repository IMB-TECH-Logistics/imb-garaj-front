// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

// G-30: tasdiqni bekor qilishda shu davrda to'lov bo'lsa be 409 qaytaradi — ro'yxat ko'rsatiladi, tasdiqlansa confirm.
vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => ({ t: (k: string) => k }),
}))
vi.mock("../index", () => ({ Money: (p: { value: string | number }) => <i data-money={String(p.value)} /> }))

import { paymentsWarning, UnapprovePaymentsDialog } from "../unapprove-payments"

const pay = { kontragent: 7, name: "Izumi Invest", date: "2026-11-05", amount: "1000000", pending: true }
const err = (status: number, data: unknown) => ({ response: { status, data } })

afterEach(cleanup)

describe("paymentsWarning", () => {
    it("409 payments_exist -> ro'yxat", () => {
        expect(paymentsWarning(err(409, { code: "payments_exist", requires_confirm: true, payments: [pay] }))).toEqual([pay])
    })
    it("boshqa xatolar -> null (oddiy xato xabari)", () => {
        expect(paymentsWarning(err(400, { detail: "Hisobot tasdiqlanmagan." }))).toBeNull()
        expect(paymentsWarning(err(409, { detail: "x" }))).toBeNull()
        expect(paymentsWarning(new Error("network"))).toBeNull()
        expect(paymentsWarning(undefined)).toBeNull()
    })
})

describe("UnapprovePaymentsDialog", () => {
    it("yopiq: payments=null", () => {
        render(<UnapprovePaymentsDialog payments={null} onCancel={vi.fn()} onConfirm={vi.fn()} />)
        expect(screen.queryByTestId("unapprove-payments")).toBeNull()
    })
    it("to'lovlarni ko'rsatadi, tasdiq va bekor tugmalari ishlaydi", () => {
        const onCancel = vi.fn()
        const onConfirm = vi.fn()
        render(<UnapprovePaymentsDialog payments={[pay]} onCancel={onCancel} onConfirm={onConfirm} />)
        const list = screen.getByTestId("unapprove-payments")
        expect(list.textContent).toContain("Izumi Invest")
        expect(list.textContent).toContain("05.11.2026")
        expect(list.textContent).toContain("fin_report.dist.payments_warn_pending")
        expect(list.querySelector("[data-money]")?.getAttribute("data-money")).toBe("1000000")
        fireEvent.click(screen.getByText("fin_report.dist.payments_warn_confirm"))
        expect(onConfirm).toHaveBeenCalledTimes(1)
        fireEvent.click(screen.getByText("actions.cancel"))
        expect(onCancel).toHaveBeenCalled()
    })
})
