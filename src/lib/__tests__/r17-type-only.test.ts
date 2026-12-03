import { beforeEach, describe, expect, it, vi } from "vitest"

const toast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn(), warning: vi.fn() }))
vi.mock("sonner", () => ({ toast }))
vi.mock("@/i18n/i18n", () => ({
    default: { t: (k: string, o?: Record<string, unknown>) => (o ? `${k}|${JSON.stringify(o)}` : k) },
}))

import { parseWholeAmount } from "../amount-input"
import { formatIntRu } from "../number-format"
import { handleFormError, handleQueryError } from "../show-form-errors"
import { errText } from "@/pages/ai-assistant/ai-utils"
import { looseSearch } from "../router-search"

// R17: `any` -> aniq tip. Runtime o'zgargan qatorlar (regex escape, handleFormError/QueryError) xulqi qotirilgan.
describe("R17 regex escape (literal NBSP -> \\u00a0)", () => {
    it("amount-input: NBSP va narrow NBSP minglik ajratgich", () => {
        const p1 = parseWholeAmount("1 500")
        const p2 = parseWholeAmount("1 500 000")
        expect(p1).toMatchObject({ ok: true, value: 1500 })
        expect(p2).toMatchObject({ ok: true, value: 1500000 })
        expect(parseWholeAmount("1'500")).toMatchObject({ ok: true, value: 1500 })
    })
    it("number-format: ru-RU guruhlash NBSP -> oddiy probel", () => {
        const out = formatIntRu(1234567)
        expect(out).toBe("1 234 567")
        expect(out.includes(" ")).toBe(false)
    })
})

describe("R17 show-form-errors", () => {
    beforeEach(() => vi.clearAllMocks())
    it("status_transition forbidden -> xabar, duration 5000", () => {
        handleFormError({ status: 400, response: { data: { status_transition: { code: "forbidden", from: 1, to: 2 } } } })
        expect(toast.error).toHaveBeenCalledTimes(1)
        expect(toast.error.mock.calls[0]![1]).toEqual({ duration: 5000 })
    })
    it("maydon xatosi form.setError ga boradi", () => {
        const setError = vi.fn()
        const form = { getValues: () => ({ amount: 1 }), setError } as never
        handleFormError({ status: 400, response: { data: { amount: ["bad"] } } }, form)
        expect(setError).toHaveBeenCalledWith("amount", { type: "validate", message: "bad" })
        expect(toast.error).not.toHaveBeenCalled()
    })
    it("formsiz 400: detail", () => {
        handleFormError({ status: 400, response: { data: { detail: "yo'q" } } })
        expect(toast.error).toHaveBeenCalledWith("yo'q", { duration: 5000 })
    })
    it("5xx -> umumiy xato", () => {
        handleFormError({ status: 500, response: { data: {} } })
        expect(toast.error).toHaveBeenCalledWith("messages.error")
    })
    it("handleQueryError: 4xx jim, tarmoq xatosi xabar beradi, deep_page_limit", () => {
        handleQueryError({ response: { status: 404 } })
        expect(toast.error).not.toHaveBeenCalled()
        handleQueryError({ code: "ECONNABORTED" })
        expect(toast.error.mock.calls[0]![0]).toBe("messages.request_timeout")
        handleQueryError({ response: { status: 400, data: { code: "deep_page_limit", detail: "chuqur" } } })
        expect(toast.error.mock.calls[1]![0]).toBe("chuqur")
    })
})

describe("R17 yordamchilar", () => {
    it("errText", () => {
        expect(errText({ response: { data: { detail: "x" } } })).toBe("x")
        expect(errText(undefined)).toBe("Xatolik yuz berdi")
    })
    it("looseSearch — identity", () => {
        const f = (p: object) => p
        expect(looseSearch(f)).toBe(f)
    })
})
