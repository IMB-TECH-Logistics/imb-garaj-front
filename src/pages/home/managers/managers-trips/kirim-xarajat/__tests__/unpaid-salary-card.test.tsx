// @vitest-environment jsdom
import { renderHook } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

let preview: Record<string, unknown> | undefined

vi.mock("@/hooks/useGet", () => ({ useGet: () => ({ data: preview }) }))
vi.mock("react-i18next", async (orig) => ({ ...(await orig<typeof import("react-i18next")>()), useTranslation: () => ({ t: (k: string) => k }) }))
vi.mock("../../../manager-reys/extra-pay-modal", () => ({}))

import { useClosePreview } from "../use-close-preview"

const run = (salarySum = 0, salaryOrderIds: number[] = []) =>
    renderHook(() => useClosePreview({ tripId: 809, hideToggle: true, salarySum, salaryOrderIds })).result.current

describe("Oylik kartasi: to'lanmagan oylik", () => {
    it("VST 809: kartalar ayirmasi qoldiqqa teng", () => {
        preview = {
            due: 45041000,
            salary_orders: [
                { order: 6162, route: "A", date: "2026-11-05", paid: false, amount: null, tariff: null },
                { order: 6813, route: "B", date: "2026-12-11", paid: false, amount: 600000, tariff: 600000 },
            ],
        }
        const r = run()
        expect(r.salaryCardTotal).toBe(600000)
        expect(r.pendingSalaryRows).toEqual([{ key: "s6813", order: 6813, route: "B", date: "2026-12-11", amount: 600000, waived: false, canWaive: false }])
        expect(30000000 + 81000000 - 65959000 - r.salaryCardTotal).toBe(r.profit)
    })
    it("yozuvi ro'yxatda bor oylik ikki marta qo'shilmaydi", () => {
        preview = { due: 1000, salary_orders: [{ order: 1, route: "A", paid: false, amount: 300, tariff: 300 }] }
        const r = run(300, [1])
        expect(r.salaryCardTotal).toBe(300)
        expect(r.pendingSalaryRows).toHaveLength(1)
    })
    it("«Oylik berilmaydi»: oylik 0, qoldiq ayirilmaydi, qator qaytarish uchun qoladi", () => {
        preview = { due: 45041000, salary_orders: [{ order: 6813, route: "B", paid: false, waived: true, amount: 0, tariff: 600000 }] }
        const r = run(0, [6813])
        expect(r.salaryCardTotal).toBe(0)
        expect(r.profit).toBe(45041000)
        expect(r.pendingSalaryRows).toMatchObject([{ order: 6813, amount: 0, waived: true, canWaive: true }])
    })
    it("to'langan oylik to'lanmagan deb ko'rinmaydi", () => {
        preview = { due: 1000, salary_orders: [{ order: 1, route: "A", paid: true, amount: 0, tariff: 300 }] }
        const r = run(300, [1])
        expect(r.salaryCardTotal).toBe(300)
    })
})
