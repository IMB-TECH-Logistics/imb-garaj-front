// @vitest-environment jsdom
import { renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

// G-27: tarif saqlash — oldindan ko'rish -> tasdiq -> tasdiq bayrog'i bilan saqlash.
const state = vi.hoisted(() => ({ confirm: vi.fn() }))

vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => ({ t: (k: string, o?: Record<string, unknown>) => (o ? `${k}:${JSON.stringify(o)}` : k) }),
}))
vi.mock("@/hooks/useConfirm", () => ({ useConfirm: () => state.confirm }))

import { CONFIRM_FIELD, PREVIEW_FIELD, useSalaryChangeSave } from "../salary-change-confirm"

const URL = "driver-salaries/viloyat-tariffs"
const BODY = { from_region: 1, to_region: 2, amount: "600000", valid_from: "2026-10-01" }

const save = () => renderHook(() => useSalaryChangeSave()).result.current

describe("useSalaryChangeSave", () => {
    beforeEach(() => state.confirm.mockReset())

    it("ta'sir bor: tasdiq so'raladi, tasdiqlansa confirm bayrog'i bilan saqlanadi", async () => {
        const post = vi.fn()
            .mockResolvedValueOnce({ count: 3, old_total: "0", new_total: "1800000", zero_filled: 3 })
            .mockResolvedValueOnce({})
        state.confirm.mockResolvedValue(true)

        await expect(save()(post, URL, BODY)).resolves.toBe(true)

        expect(post).toHaveBeenNthCalledWith(1, URL, { ...BODY, [PREVIEW_FIELD]: true })
        expect(post).toHaveBeenNthCalledWith(2, URL, { ...BODY, [CONFIRM_FIELD]: true })
        const arg = state.confirm.mock.calls[0]![0] as { title: string; description: string }
        expect(arg.title).toBe("page.vt_salary_change_title")
        expect(arg.description).toContain("page.vt_salary_change_desc")
        expect(arg.description).toContain('"count":3')
        expect(arg.description).toContain("page.vt_salary_change_zero")
    })

    it("bekor qilinsa saqlanmaydi", async () => {
        const post = vi.fn().mockResolvedValueOnce({ count: 1, old_total: 500, new_total: 600 })
        state.confirm.mockResolvedValue(false)

        await expect(save()(post, URL, BODY)).resolves.toBe(false)
        expect(post).toHaveBeenCalledTimes(1)
    })

    it("ta'sir yo'q: tasdiqsiz darhol saqlanadi", async () => {
        const post = vi.fn().mockResolvedValueOnce({ count: 0, old_total: 0, new_total: 0 }).mockResolvedValueOnce({})

        await expect(save()(post, URL, BODY)).resolves.toBe(true)
        expect(state.confirm).not.toHaveBeenCalled()
        expect(post).toHaveBeenCalledTimes(2)
    })

    it("preview xatosi tashqariga chiqadi (saqlanmaydi)", async () => {
        const post = vi.fn().mockRejectedValueOnce(new Error("400"))
        await expect(save()(post, URL, BODY)).rejects.toThrow("400")
        expect(post).toHaveBeenCalledTimes(1)
    })
    it("G-119: oylik o'zgarmasa ham qo'lda oylik tarifdan farq qilsa ogohlantiriladi", async () => {
        const post = vi.fn()
            .mockResolvedValueOnce({ count: 0, old_total: 0, new_total: 0, manual_kept: 2 })
            .mockResolvedValueOnce({})
        state.confirm.mockResolvedValue(true)

        await expect(save()(post, URL, BODY)).resolves.toBe(true)

        const arg = state.confirm.mock.calls[0]![0] as { title: string; description: string }
        expect(arg.title).toBe("page.vt_salary_change_manual_title")
        expect(arg.description).toContain("page.vt_salary_change_manual")
        expect(arg.description).not.toContain("page.vt_salary_change_desc")
        expect(post).toHaveBeenNthCalledWith(2, URL, { ...BODY, [CONFIRM_FIELD]: true })
    })
})
