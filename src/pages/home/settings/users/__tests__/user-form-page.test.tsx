// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// CLEAN-44 (H21): UserFormPage bo'linishidan oldingi xulqni qotiruvchi snapshot + SUBMIT testi.
const state = vi.hoisted(() => ({
    log: [] as string[],
    id: undefined as string | undefined,
    control: true,
    gets: {} as Record<string, unknown>,
    userError: undefined as unknown,
    getCalls: [] as unknown[][],
    posts: [] as unknown[][],
    patches: [] as unknown[][],
    fail: false,
    navigate: vi.fn(),
    toast: vi.fn(),
    remove: vi.fn(),
    perm: undefined as unknown,
    form: undefined as undefined | { setValue: (n: string, v: unknown) => void },
}))

vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => { state.log.push("t"); return { t: (k: string) => k } },
}))
vi.mock("sonner", () => ({ toast: { success: (m: string) => state.toast(m) } }))
vi.mock("@tanstack/react-query", async (orig) => ({
    ...(await orig<typeof import("@tanstack/react-query")>()),
    useQueryClient: () => { state.log.push("qc"); return { removeQueries: state.remove } },
}))
vi.mock("@tanstack/react-router", () => ({
    useNavigate: () => { state.log.push("navigate"); return state.navigate },
    useParams: () => { state.log.push("params"); return { id: state.id } },
}))
vi.mock("@/constants/useUser", () => ({ useHasAction: (k: string) => { state.log.push(`action:${k}`); return state.control } }))
vi.mock("@/hooks/useGet", () => ({
    useGet: (url: string, o: unknown) => {
        state.log.push(`get:${url}`); state.getCalls.push([url, o])
        return { data: state.gets[url], error: /^users\/\d/.test(url) ? state.userError : undefined }
    },
}))
vi.mock("@hookform/resolvers/zod", () => ({ zodResolver: () => async (values: unknown) => ({ values, errors: {} }) }))
vi.mock("@/lib/form-schemas/settings-simple", () => ({ userSchema: (_t: unknown, edit: boolean) => { state.log.push(`schema:${edit}`); return {} } }))
vi.mock("@/hooks/usePost", () => ({
    usePost: () => { state.log.push("usePost"); return { mutateAsync: async (...a: unknown[]) => { state.posts.push(a); if (state.fail) throw new Error("x") }, isPending: false } },
}))
vi.mock("@/hooks/usePatch", () => ({
    usePatch: () => { state.log.push("usePatch"); return { mutateAsync: async (...a: unknown[]) => { state.patches.push(a); if (state.fail) throw new Error("x") }, isPending: false } },
}))
vi.mock("@/components/custom/forbidden", () => ({ default: (p: { to: string }) => <i data-forbidden={p.to} /> }))
vi.mock("@/components/form/input", () => ({
    default: (p: { name: string; label: string; required?: boolean; maxLength?: number; placeholder?: string; methods: { setValue: (n: string, v: unknown) => void } }) => {
        state.form = p.methods
        return <input data-f={p.name} aria-label={p.label} data-req={String(!!p.required)} data-ml={String(p.maxLength)} placeholder={p.placeholder} readOnly />
    },
}))
vi.mock("@/components/form/password-field", () => ({
    PasswordField: (p: { name: string; label: string; required?: boolean; placeholder?: string }) => <input data-f={p.name} aria-label={p.label} data-req={String(!!p.required)} placeholder={p.placeholder} readOnly />,
}))
vi.mock("@/components/form/combobox", () => ({
    FormCombobox: (p: { options: unknown[]; name: string; labelKey: string; valueKey: string; label: string; required?: boolean }) => <i data-combo={`${p.name}|${p.labelKey}|${p.valueKey}|${p.label}|${p.required}|${JSON.stringify(p.options)}`} />,
}))
vi.mock("@/components/ui/switch", () => ({
    Switch: (p: { checked: boolean; onCheckedChange: (c: boolean) => void }) => <button type="button" role="switch" data-sw={String(p.checked)} onClick={() => p.onCheckedChange(!p.checked)} />,
}))
vi.mock("../permission-field", () => ({ default: (p: { inherited: unknown }) => <i data-perm={JSON.stringify(p.inherited)} /> }))

import UserFormPage from "../user-form-page"

const roles = { results: [{ id: 1, name: "Haydovchi", actions: ["d1"] }, { id: 2, name: "Menejer", actions: ["a1", "a2"] }] }
const user = { id: 7, first_name: "Ali", last_name: "Valiyev", username: "ali", role: 2, actions: ["x"], inherits_role: true, password: "zzz" }
const dump = (c: HTMLElement) => c.innerHTML.replace(/id="[^"]*"|aria-[a-z]+="[^"]*"|for="[^"]*"|data-state="[^"]*"/g, "")
const submit = async (c: HTMLElement) => { await act(async () => { fireEvent.submit(c.querySelector("form") as HTMLElement) }); await new Promise((r) => setTimeout(r, 20)) }

beforeEach(() => {
    Object.assign(state, { log: [], id: undefined, control: true, gets: { "users/roles": roles }, userError: undefined, getCalls: [], posts: [], patches: [], fail: false })
    for (const f of [state.navigate, state.toast, state.remove]) f.mockClear()
})
afterEach(cleanup)

describe("UserFormPage (CLEAN-44 H21)", () => {
    it("snapshot: yangi foydalanuvchi", () => {
        expect(dump(render(<UserFormPage />).container)).toMatchSnapshot()
    })
    it("snapshot: tahrir (meros ruxsatlar)", () => {
        state.id = "7"; state.gets = { "users/roles": roles, "users/7": user }
        expect(dump(render(<UserFormPage />).container)).toMatchSnapshot()
    })
    it("snapshot: Forbidden / yuklanmoqda / 404 / boshqa xato", () => {
        state.control = false
        expect(dump(render(<UserFormPage />).container)).toMatchSnapshot()
        cleanup(); state.control = true; state.id = "7"; state.gets = { "users/roles": roles }
        expect(dump(render(<UserFormPage />).container)).toMatchSnapshot()
        cleanup(); state.userError = { response: { status: 404 } }
        const c = render(<UserFormPage />)
        expect(dump(c.container)).toMatchSnapshot()
        fireEvent.click(screen.getByText("page.back_to_list"))
        expect(state.navigate).toHaveBeenCalledWith({ to: "/users" })
        cleanup(); state.userError = { response: { status: 500 } }
        expect(dump(render(<UserFormPage />).container)).toMatchSnapshot()
    })
    it("hook va GET tartibi", () => {
        state.id = "7"; state.gets = { "users/roles": roles, "users/7": user }
        render(<UserFormPage />)
        expect(state.log.slice(0, 10)).toEqual(["t", "navigate", "params", "action:settings_users_control", "get:users/7", "get:users/roles", "schema:true", "qc", "usePost", "usePatch"])
        expect(state.getCalls.slice(0, 2)).toEqual([["users/7", { enabled: true, options: { retry: false } }], ["users/roles", undefined]])
        cleanup(); state.log = []; state.id = undefined; state.getCalls = []
        render(<UserFormPage />)
        expect(state.getCalls[0]).toEqual(["", { enabled: false, options: { retry: false } }])
    })
    it("SUBMIT yaratish: POST users, removeQueries, toast, navigate", async () => {
        const { container } = render(<UserFormPage />)
        state.form?.setValue("first_name", "Ali"); state.form?.setValue("username", "ali"); state.form?.setValue("password", "pw")
        await submit(container)
        expect(state.patches).toEqual([])
        expect(state.posts).toHaveLength(1)
        expect(state.posts[0]?.[0]).toBe("users")
        expect(state.posts[0]?.[1]).toMatchSnapshot()
        expect(state.remove).toHaveBeenCalledWith({ queryKey: ["users"] })
        expect(state.toast).toHaveBeenCalledWith("messages.success_add")
        expect(state.navigate).toHaveBeenCalledWith({ to: "/users" })
    })
    it("SUBMIT tahrir: PATCH users/7, parolsiz; parol bilan; haydovchi roli actions=[]", async () => {
        state.id = "7"; state.gets = { "users/roles": roles, "users/7": user }
        const a = render(<UserFormPage />)
        await submit(a.container)
        expect(state.patches[0]?.[0]).toBe("users/7")
        expect("password" in (state.patches[0]?.[1] as object)).toBe(false)
        expect(state.patches[0]?.[1]).toMatchSnapshot()
        expect(state.toast).toHaveBeenCalledWith("messages.success_edit")
        cleanup(); state.patches = []
        const b = render(<UserFormPage />)
        state.form?.setValue("password", "newpw")
        state.form?.setValue("role", 1)
        await submit(b.container)
        expect(state.patches[0]?.[1]).toMatchSnapshot()
    })
    it("xato: yuborish yiqilsa toast/navigate/removeQueries yo'q", async () => {
        state.fail = true
        const { container } = render(<UserFormPage />)
        await submit(container)
        expect(state.toast).not.toHaveBeenCalled()
        expect(state.navigate).not.toHaveBeenCalled()
        expect(state.remove).not.toHaveBeenCalled()
    })
    it("haydovchi roli: ruxsatlar bo'limi yashirin; orqaga tugmasi", () => {
        const c = render(<UserFormPage />)
        state.form?.setValue("role", 1)
        fireEvent.click(screen.getByLabelText("actions.back"))
        expect(state.navigate).toHaveBeenCalledWith({ to: "/users" })
        expect(c.container.querySelector("[data-perm]")).not.toBeNull()
    })
})
