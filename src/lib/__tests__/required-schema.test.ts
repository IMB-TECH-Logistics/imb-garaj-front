import type { TFunction } from "i18next"
import { describe, expect, it } from "vitest"
import { nameSchema } from "../required-schema"

const t = ((k: string, o?: { field?: string | undefined }) =>
    `${k}:${o?.field ?? ""}`) as unknown as TFunction
const MSG = "validation.required_field:Nomi"

describe("nameSchema (FormInput required bilan bir xil matn)", () => {
    const s = nameSchema(t, "Nomi")
    const msg = (v: unknown) => {
        const r = s.safeParse(v)
        return r.success ? null : r.error.issues[0]!.message
    }
    it("bo'sh va yo'q qiymatda aynan required_field matni", () => {
        expect(msg({ name: "" })).toBe(MSG)
        expect(msg({})).toBe(MSG)
        expect(msg({ name: undefined })).toBe(MSG)
    })
    it("bo'sh joy RHF required kabi o'tadi", () => {
        expect(msg({ name: " " })).toBeNull()
    })
    it("qo'shimcha maydonlar (id) payloadda saqlanadi", () => {
        const r = s.parse({ id: 5, name: "a" })
        expect(r).toEqual({ id: 5, name: "a" })
    })
})
