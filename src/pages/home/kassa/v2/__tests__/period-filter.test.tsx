// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

const state = vi.hoisted(() => ({ search: {} as Record<string, unknown>, navigate: vi.fn(), onChange: undefined as undefined | ((a?: string, b?: string) => void) }))
vi.mock("react-i18next", async (orig) => ({ ...(await orig<typeof import("react-i18next")>()), useTranslation: () => ({ t: (k: string) => k }) }))
vi.mock("sonner", () => ({ toast: { warning: vi.fn() } }))
vi.mock("@tanstack/react-router", () => ({ useSearch: () => state.search, useNavigate: () => state.navigate }))
vi.mock("@/components/custom/year-month-range", () => ({
    YearMonthRange: (p: { onChange: (a?: string, b?: string) => void }) => { state.onChange = p.onChange; return null },
}))

import { KassaPeriodFilter } from "../period-filter"

afterEach(() => { cleanup(); state.navigate.mockReset(); state.search = {} })

describe("KassaPeriodFilter page saqlanishi", () => {
    it("birinchi yuklanishda standart davr yozilganda ?page=2 saqlanadi", () => {
        state.search = { page: 2 }
        render(<KassaPeriodFilter />)
        expect(state.navigate).toHaveBeenCalledTimes(1)
        const arg = state.navigate.mock.calls[0]![0]
        expect(arg.replace).toBe(true)
        expect(arg.search.page).toBe(2)
        expect(arg.search.from_date).toBeTruthy()
    })
    it("foydalanuvchi davrni o'zi o'zgartirsa page 1 ga tushadi (page olib tashlanadi)", () => {
        state.search = { page: 3, from_date: "2026-11-01", to_date: "2026-11-30" }
        render(<KassaPeriodFilter />)
        expect(state.navigate).not.toHaveBeenCalled()
        state.onChange!("2026-10-01", "2026-10-31")
        const arg = state.navigate.mock.calls[0]![0]
        expect(arg.search.page).toBeUndefined()
        expect(arg.search.from_date).toBe("2026-10-01")
    })
})
