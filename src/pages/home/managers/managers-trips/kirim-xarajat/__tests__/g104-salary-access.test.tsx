// @vitest-environment jsdom
import { renderHook } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

// G-104: oylik bo'limi va qoldiq hisobi «Haydovchi oyligini ko'rish» ruxsatiga bog'liq (lavozimga emas)
let codes: string[] = []
let preview: Record<string, unknown> | undefined

vi.mock("@/constants/useUser", () => ({
    useHasAction: (c: string | string[]) => (Array.isArray(c) ? c : [c]).some((x) => codes.includes(x)),
}))
vi.mock("@/hooks/useGet", () => ({ useGet: () => ({ data: preview }) }))
vi.mock("react-i18next", async (orig) => ({ ...(await orig<typeof import("react-i18next")>()), useTranslation: () => ({ t: (k: string) => k }) }))
vi.mock("../../../manager-reys/extra-pay-modal", () => ({}))

import { useSectionAccess } from "../t-account-access"
import { useClosePreview } from "../use-close-preview"

describe("G-104: useSectionAccess oylik", () => {
    it("bo'lim kodi bor, ruxsat yo'q -> oylik ko'rinmaydi", () => {
        codes = ["trip_kassa_salary_view", "trip_kassa_salary_control"]
        const { result } = renderHook(() => useSectionAccess())
        expect(result.current.oylik).toEqual({ view: false, control: false })
    })
    it("bo'lim kodi + ruxsat -> ko'rinadi", () => {
        codes = ["trip_kassa_salary_view", "trip_kassa_salary_control", "driver_salary_amounts_view"]
        const { result } = renderHook(() => useSectionAccess())
        expect(result.current.oylik).toEqual({ view: true, control: true })
    })
})

describe("G-104: useClosePreview qoldig'i", () => {
    it("oylik yashirin -> qoldiq serverdagi net", () => {
        preview = { due: 700, net: 400, salary_hidden: true }
        const { result } = renderHook(() => useClosePreview({ tripId: 1, hideToggle: true, salarySum: 0 }))
        expect(result.current.profit).toBe(400)
    })
    it("oylik ko'rinadi -> due - oylik (eskicha)", () => {
        preview = { due: 700, net: 400, salary_default: 300, salary_orders: [{ amount: 300, tariff: 300 }] }
        const { result } = renderHook(() => useClosePreview({ tripId: 1, hideToggle: true, salarySum: 0 }))
        expect(result.current.profit).toBe(400)
    })
})
