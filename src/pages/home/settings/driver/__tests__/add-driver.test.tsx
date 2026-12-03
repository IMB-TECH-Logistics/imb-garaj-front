// @vitest-environment jsdom
import { act, cleanup, fireEvent, render } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// CLEAN-44 (H21): DriverForm bo'linishidan oldingi xulqni qotiruvchi snapshot + SUBMIT testi.
const state = vi.hoisted(() => ({
    log: [] as string[],
    posts: [] as unknown[][],
    patches: [] as unknown[][],
    photoPosts: [] as unknown[][],
    photoDeletes: [] as unknown[][],
    photoFail: false,
    opts: {} as Record<string, Record<string, (...a: unknown[]) => unknown>>,
    toast: vi.fn(),
    toastErr: vi.fn(),
    invalidate: vi.fn(),
    formErr: vi.fn(),
    ctx: undefined as undefined | Record<string, unknown>,
    ctxs: [] as Record<string, unknown>[],
}))

vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => { state.log.push("t"); return { t: (k: string) => k } },
}))
vi.mock("sonner", () => ({ toast: { success: (m: string) => state.toast(m), error: (m: string) => state.toastErr(m) } }))
vi.mock("@tanstack/react-query", async (orig) => ({
    ...(await orig<typeof import("@tanstack/react-query")>()),
    useQueryClient: () => { state.log.push("qc"); return { invalidateQueries: state.invalidate } },
}))
vi.mock("@hookform/resolvers/zod", () => ({ zodResolver: () => async (values: unknown) => ({ values, errors: {} }) }))
vi.mock("@/lib/form-schemas/settings-simple", () => ({ driverSchema: (_t: unknown, edit: boolean) => { state.log.push(`schema:${edit}`); return {} } }))
vi.mock("@/lib/show-form-errors", () => ({ handleFormError: (...a: unknown[]) => state.formErr(...a) }))
vi.mock("@/hooks/usePost", () => ({
    usePost: (o: Record<string, (...a: unknown[]) => unknown>) => {
        state.log.push("usePost"); state.opts.post = o
        return { mutate: (...a: unknown[]) => { state.posts.push(a) }, isPending: false }
    },
    postRequest: async (...a: unknown[]) => { state.photoPosts.push(a); if (state.photoFail) throw new Error("p") },
}))
vi.mock("@/hooks/usePatch", () => ({
    usePatch: (o: Record<string, (...a: unknown[]) => unknown>) => {
        state.log.push("usePatch"); state.opts.patch = o
        return { mutate: (...a: unknown[]) => { state.patches.push(a) }, isPending: false }
    },
}))
vi.mock("@/hooks/useDelete", () => ({ deleteRequest: async (...a: unknown[]) => { state.photoDeletes.push(a) } }))
vi.mock("@/hooks/useModal", () => ({ useModal: () => ({ closeModal: vi.fn() }) }))
vi.mock("@/store/global-store", () => ({ useGlobalStore: () => ({ getData: () => undefined, clearKey: vi.fn() }) }))
const sec = vi.hoisted(() => (name: string) => (p: Record<string, unknown>) => { state.ctx = p; state.ctxs.push(p); return <i data-sec={name} /> })
vi.mock("../driver-sections-a", () => ({
    DriverPersonalSection: sec("personal"), DriverPhonesSection: sec("phones"), DriverDocumentsSection: sec("docs"),
}))
vi.mock("../driver-sections-b", () => ({
    DriverJobsSection: sec("jobs"), DriverSkillsSection: sec("skills"), DriverExtraSection: sec("extra"), DriverCredentialsSection: sec("cred"),
}))

import { DriverForm } from "../add-driver"

type Form = { setValue: (n: string, v: unknown) => void; getValues: () => Record<string, unknown>; setError: unknown }
const driver = (o: Record<string, unknown> = {}) => ({
    id: 9, username: "ali", driver: { phone: "901234567", photo: "", ...o },
}) as never
const dump = (c: HTMLElement) => c.innerHTML.replace(/id="[^"]*"|aria-[a-z]+="[^"]*"|for="[^"]*"/g, "")
const submit = async (c: HTMLElement) => { await act(async () => { fireEvent.submit(c.querySelector("form") as HTMLElement) }); await new Promise((r) => setTimeout(r, 20)) }
const form = () => state.ctx?.form as unknown as Form & { setError: ReturnType<typeof vi.fn> }

beforeEach(() => {
    Object.assign(state, { log: [], posts: [], patches: [], photoPosts: [], photoDeletes: [], photoFail: false, opts: {}, ctx: undefined, ctxs: [] })
    for (const f of [state.toast, state.toastErr, state.invalidate, state.formErr]) f.mockClear()
})
afterEach(cleanup)

describe("DriverForm (CLEAN-44 H21)", () => {
    it("snapshot: modal va sahifa rejimi, ctx qiymatlari", () => {
        const onDone = vi.fn()
        const a = render(<DriverForm onDone={onDone} />)
        expect(dump(a.container)).toMatchSnapshot()
        const c = state.ctx as Record<string, unknown>
        expect({ page: c.page, sectionCls: c.sectionCls, titleCls: c.titleCls, gridCls: c.gridCls, marital: c.maritalOptions, health: c.healthOptions, had: c.hadAccident, h: c.health, conv: c.convicted, jobs: (c.jobs as { fields: unknown[] }).fields }).toMatchSnapshot()
        cleanup()
        const b = render(<DriverForm onDone={onDone} page onCancel={() => undefined} currentDriver={driver()} />)
        expect(dump(b.container)).toMatchSnapshot()
        expect((state.ctx as Record<string, unknown>).sectionCls).toMatchSnapshot()
    })
    it("hook tartibi", () => {
        render(<DriverForm onDone={vi.fn()} />)
        expect(state.log.slice(0, 5)).toEqual(["t", "qc", "schema:false", "usePost", "usePatch"])
    })
    it("SUBMIT yaratish: POST settings/drivers; photo_file ketmaydi; yangi parol bilan", async () => {
        const { container } = render(<DriverForm onDone={vi.fn()} />)
        form().setValue("driver.phone", "90 123 45 67")
        form().setValue("driver.had_accident", false)
        form().setValue("driver.accident_note", "x")
        form().setValue("driver.health", "excellent")
        form().setValue("driver.health_note", "y")
        form().setValue("driver.convicted", true)
        form().setValue("driver.convicted_note", "z")
        form().setValue("password", "pw1")
        await submit(container)
        expect(state.patches).toEqual([])
        expect(state.posts).toHaveLength(1)
        expect(state.posts[0]?.[0]).toBe("users/drivers")
        expect(JSON.parse(JSON.stringify(state.posts[0]?.[1]))).toMatchSnapshot()
    })
    it("SUBMIT tahrir: PATCH settings/drivers/9; parol bo'sh bo'lsa ketmaydi, to'ldirilsa ketadi", async () => {
        const a = render(<DriverForm onDone={vi.fn()} currentDriver={driver()} />)
        await submit(a.container)
        expect(state.patches).toHaveLength(1)
        expect(state.patches[0]?.[0]).toBe("users/drivers/9")
        expect("password" in (state.patches[0]?.[1] as object)).toBe(false)
        expect(JSON.parse(JSON.stringify(state.patches[0]?.[1]))).toMatchSnapshot()
        cleanup(); state.patches = []
        const b = render(<DriverForm onDone={vi.fn()} currentDriver={driver()} />)
        form().setValue("password", "secret")
        await submit(b.container)
        expect((state.patches[0]?.[1] as Record<string, unknown>).password).toBe("secret")
    })
    it("validatsiya: litsenziya sanalari, telefon uzunligi, qarindosh telefoni", async () => {
        const a = render(<DriverForm onDone={vi.fn()} />)
        const errSpy = vi.spyOn(form(), "setError" as never) as unknown as ReturnType<typeof vi.fn>
        form().setValue("driver.license_issued_date", "2030-01-01")
        form().setValue("driver.driver_license_date", "2029-01-01")
        form().setValue("driver.phone", "901234567")
        await submit(a.container)
        expect(state.toastErr.mock.calls).toEqual([["anketa.issued_after_expiry"]])
        expect(errSpy.mock.calls).toEqual([["driver.license_issued_date", { type: "manual", message: "anketa.issued_after_expiry" }]])
        expect(state.posts).toEqual([])
        cleanup(); state.toastErr.mockClear()
        const b = render(<DriverForm onDone={vi.fn()} />)
        const e2 = vi.spyOn(form(), "setError" as never) as unknown as ReturnType<typeof vi.fn>
        form().setValue("driver.phone", "123")
        await submit(b.container)
        expect(state.toastErr.mock.calls).toEqual([["toast.error_phone"]])
        expect(e2.mock.calls).toEqual([["driver.phone", { type: "manual", message: "settings.driver.phone_12_digits" }]])
        cleanup(); state.toastErr.mockClear()
        const c = render(<DriverForm onDone={vi.fn()} />)
        form().setValue("driver.phone", "901234567")
        const e3 = vi.spyOn(form(), "setError" as never) as unknown as ReturnType<typeof vi.fn>
        form().setValue("driver.relative_phone_2", "12345")
        await submit(c.container)
        expect(state.toastErr.mock.calls).toEqual([["toast.error_phone"]])
        expect(e3.mock.calls).toEqual([["driver.relative_phone_2", { type: "manual", message: "settings.driver.phone_12_digits" }]])
        expect(state.posts).toEqual([])
    })
    it("onSuccess: foto yuklash/o'chirish, toast, invalidate, onDone", async () => {
        const onDone = vi.fn()
        render(<DriverForm onDone={onDone} currentDriver={driver({ photo: "http://p" })} />)
        form().setValue("photo_file", null)
        await act(async () => { await state.opts.patch?.onSuccess?.({ id: 9 }) })
        expect(state.photoDeletes).toEqual([["users/drivers/9/photo"]])
        expect(state.toast).toHaveBeenCalledWith("messages.success_edit")
        expect(state.invalidate).toHaveBeenCalledTimes(1)
        expect(onDone).toHaveBeenCalledWith({ id: 9 })
        cleanup()
        render(<DriverForm onDone={onDone} />)
        const file = new File(["a"], "a.png")
        form().setValue("photo_file", file)
        await act(async () => { await state.opts.post?.onSuccess?.({ id: 4 }) })
        expect(state.photoPosts[0]?.[0]).toBe("users/drivers/4/photo")
        expect(state.toast).toHaveBeenLastCalledWith("messages.success_add")
        state.photoFail = true
        form().setValue("photo_file", file)
        await act(async () => { await state.opts.post?.onSuccess?.({ id: 4 }) })
        expect(state.toastErr).toHaveBeenCalledWith("driver_form.photo_failed")
    })
    it("onError -> handleFormError(error, form)", () => {
        render(<DriverForm onDone={vi.fn()} />)
        const e = new Error("e")
        state.opts.post?.onError?.(e)
        expect(state.formErr).toHaveBeenCalledWith(e, state.ctx?.form)
    })
})
