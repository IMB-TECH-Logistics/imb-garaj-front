// @vitest-environment jsdom
import { cleanup, render, renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

const state = vi.hoisted(() => ({ data: undefined as unknown, params: undefined as unknown }))

vi.mock("react-i18next", async (orig) => ({
    ...(await orig<object>()),
    useTranslation: () => ({ t: (k: string, o?: Record<string, unknown>) => (o ? `${k}:${JSON.stringify(o)}` : k) }),
}))
vi.mock("@/hooks/useGet", () => ({
    useGet: (_url: string, args?: { params?: unknown }) => {
        state.params = args?.params
        return { data: state.data }
    },
}))

import { GPS_DIFF_WARN, GpsMileageHint, gpsDiffRatio, useGpsMileage } from "../gps-mileage"

afterEach(() => {
    cleanup()
    state.data = undefined
    state.params = undefined
})

const gps = (over = {}) => ({ gps_km: 250.2, odometer_estimate: 10250, start_mileage: 10000, reason: null, ...over })

describe("gpsDiffRatio", () => {
    it("farq GPS ga nisbatan", () => {
        expect(gpsDiffRatio(250, 10000, 10250)).toBe(0)
        expect(gpsDiffRatio(200, 10000, 10250)).toBeCloseTo(0.25)
    })
    it("hisoblab bo'lmasa null", () => {
        expect(gpsDiffRatio(null, 10, 20)).toBeNull()
        expect(gpsDiffRatio(0, 10, 20)).toBeNull()
        expect(gpsDiffRatio(100, 10, undefined)).toBeNull()
        expect(GPS_DIFF_WARN).toBe(0.1)
    })
})

describe("GpsMileageHint", () => {
    it("GPS km ko'rinadi, farq 10% dan kam bo'lsa ogohlantirish yo'q", () => {
        const { container } = render(<GpsMileageHint gps={gps()} endMileage={10260} />)
        expect(container.textContent).toContain("trips.finish.gps_km_label")
        expect(container.querySelector('[role="alert"]')).toBeNull()
    })
    it("farq 10% dan oshsa sariq ogohlantirish", () => {
        const { container } = render(<GpsMileageHint gps={gps()} endMileage={10400} />)
        const alert = container.querySelector('[role="alert"]')
        expect(alert?.textContent).toContain("trips.finish.gps_diff_warning")
        expect(alert?.className).toContain("amber")
    })
    it("o'tgan sana: GPS qiymati yo'q, izoh bor", () => {
        const { container } = render(<GpsMileageHint gps={gps({ gps_km: null, odometer_estimate: null, reason: "past_date" })} endMileage={undefined} />)
        expect(container.textContent).toContain("trips.finish.gps_past_date")
    })
    it("GPS yo'q bo'lsa hech narsa chizilmaydi", () => {
        const { container } = render(<GpsMileageHint gps={gps({ gps_km: null, odometer_estimate: null, reason: "no_gps" })} endMileage={undefined} />)
        expect(container.innerHTML).toBe("")
    })
})

describe("useGpsMileage", () => {
    const run = (end: unknown, date?: string) => {
        const set = vi.fn()
        renderHook(() => useGpsMileage({ tripId: 5, date, getEndMileage: () => end, setEndMileage: set }))
        return set
    }
    it("bo'sh maydonga boshlang'ich + GPS ni qo'yadi", () => {
        state.data = gps()
        expect(run(undefined)).toHaveBeenCalledWith(10250)
    })
    it("menejer kiritgan qiymatga tegmaydi", () => {
        state.data = gps()
        expect(run(10300)).not.toHaveBeenCalled()
    })
    it("o'tgan sana: maydon bo'sh qoladi", () => {
        state.data = gps({ gps_km: null, odometer_estimate: null, reason: "past_date" })
        expect(run(undefined, "2026-12-01")).not.toHaveBeenCalled()
        expect(state.params).toEqual({ date: "2026-12-01" })
    })
    it("noto'g'ri javob (massiv) e'tiborga olinmaydi", () => {
        state.data = [{ id: 1 }]
        expect(run(undefined)).not.toHaveBeenCalled()
    })
})
