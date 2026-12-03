import type { TFunction } from "i18next"
import { describe, expect, it } from "vitest"
import { z } from "zod"
import { nameSchema, requiredSelect, requiredText, requiredTrimmedText } from "../required-schema"

const t = ((k: string, o?: { field?: string | undefined; label?: string | undefined }) =>
    `${k}:${o?.field ?? o?.label ?? ""}`) as unknown as TFunction

// Eski xulq: RHF built-in `required` (""/null/undefined = xato) + ixtiyoriy trim validate.
const oldRequired = (v: unknown, msg: string, trim = false) => {
    if (v === "" || v === null || v === undefined) return msg
    if (trim && typeof v === "string" && !v.trim()) return msg
    return null
}
const first = (s: z.ZodTypeAny, v: unknown) => {
    const r = s.safeParse(v)
    return r.success ? null : r.error.issues[0]!.message
}

describe("add-category-form / kontragent name", () => {
    const MSG = "validation.required_field:Nomi"
    for (const v of ["", undefined, null, " ", "a"]) {
        it(`name=${JSON.stringify(v)}`, () => {
            expect(first(nameSchema(t, "Nomi"), { name: v })).toBe(oldRequired(v, MSG))
        })
    }
    it("kontragent payload maydonlari saqlanadi", () => {
        const s = z.object({ name: requiredText(t, "Nomi"), type: requiredSelect(t, "Turi") }).passthrough()
        const v = { name: "A", phone: "1", inn: "2", type: "client", comment: "", trip_collector: true }
        expect(s.parse(v)).toEqual(v)
        expect(first(s, { ...v, type: "" })).toBe("ui.common.select_item:Turi")
        expect(first(s, { ...v, name: "" })).toBe("validation.required_field:Nomi")
    })
})

describe("move-trip select", () => {
    const MSG = "ui.common.select_item:Reys"
    const s = z.object({ trip: requiredSelect(t, "Reys") }).passthrough()
    for (const v of ["", undefined, null, 5, "7", 0]) {
        it(`trip=${JSON.stringify(v)}`, () => {
            expect(first(s, { trip: v })).toBe(oldRequired(v, MSG))
        })
    }
    it("payload qiymati o'zgarmaydi", () => {
        expect(s.parse({ trip: "7" })).toEqual({ trip: "7" })
    })
})

describe("resolve-alert comment", () => {
    const MSG = "validation.required_field:Izoh"
    const s = z.object({ comment: requiredTrimmedText(t, "Izoh") }).passthrough()
    for (const v of ["", undefined, "   ", " x ", "ok"]) {
        it(`comment=${JSON.stringify(v)}`, () => {
            expect(first(s, { comment: v })).toBe(oldRequired(v, MSG, true))
        })
    }
    it("qiymat trimsiz o'tadi (trim onSubmit da)", () => {
        expect(s.parse({ comment: " x " })).toEqual({ comment: " x " })
    })
})
