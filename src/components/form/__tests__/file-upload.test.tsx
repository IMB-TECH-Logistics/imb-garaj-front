// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { useForm } from "react-hook-form"

// CLEAN-44 (H19): FileUpload bo'linishidan oldingi xulqni qotiruvchi snapshot + SUBMIT (forma qiymati/validatsiya) testi.
const state = vi.hoisted(() => ({
    uploader: null as null | { handleChange?: ((v: unknown) => void) | undefined; props: Record<string, unknown> },
    pasteFile: null as null | ((f: File) => void),
    pasteDisabled: undefined as unknown,
    compress: vi.fn(),
    toastErr: vi.fn(),
    log: [] as string[],
}))

vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => ({ t: (k: string, o?: Record<string, unknown>) => (o ? `${k}:${JSON.stringify(o)}` : k) }),
}))
vi.mock("sonner", () => ({ toast: { error: (m: string) => state.toastErr(m) } }))
vi.mock("@/lib/compress-img", () => ({ default: (f: File) => state.compress(f) }))
vi.mock("react-drag-drop-files", () => ({
    FileUploader: (p: Record<string, unknown> & { handleChange?: (v: unknown) => void }) => {
        state.uploader = { handleChange: p.handleChange, props: p }
        return <div data-uploader data-cls={String(p.classes)} data-multiple={String(p.multiple)} data-name={String(p.name)} data-types={JSON.stringify(p.types)} data-has-handler={String(!!p.handleChange)} />
    },
}))
vi.mock("../paste-input", () => ({
    default: (p: { onFile: (f: File) => void; disabled?: boolean }) => {
        state.pasteFile = p.onFile
        state.pasteDisabled = p.disabled
        return <div data-paste data-disabled={String(p.disabled)} />
    },
}))

import FileUpload from "../file-upload"

type F = { file?: File | null; files?: File[] }
let submitted: unknown[] = []
const mk = (name: string, size = 10, type = "image/png") => {
    const f = new File(["x"], name, { type })
    Object.defineProperty(f, "size", { value: size })
    return f
}

function Harness(p: Record<string, unknown> & { initial?: unknown; disabled?: boolean }) {
    const { initial, ...rest } = p
    const form = useForm<F>({ defaultValues: initial as F, ...(p.disabled ? { disabled: true } : {}) })
    return (
        <form onSubmit={form.handleSubmit((v) => { submitted.push(v) })}>
            <FileUpload control={form.control} name={(rest.multiple ? "files" : "file") as "file"} {...(rest as object)} />
            <button type="submit">go</button>
        </form>
    )
}
const clean = (s: string) => s.replace(/id="[^"]*"|aria-[a-z]+="[^"]*"|for="[^"]*"/g, "")
const mount = (p: Record<string, unknown> = {}) => render(<Harness {...p} />)
const submit = async () => { await act(async () => { fireEvent.click(screen.getByText("go")) }) }
const flush = async () => { await act(async () => { await Promise.resolve(); await Promise.resolve() }) }

beforeEach(() => {
    submitted = []
    state.uploader = null; state.pasteFile = null; state.pasteDisabled = undefined
    state.compress.mockReset(); state.compress.mockImplementation(async (f: File) => mk("c-" + f.name, 5, f.type))
    state.toastErr.mockClear()
    URL.createObjectURL = vi.fn((f: unknown) => `blob:${(f as File).name}`) as never
})
afterEach(cleanup)

describe("FileUpload", () => {
    it("snapshot: bo'sh, label+required, xato, disabled, fayllar bilan", async () => {
        const snaps: string[] = []
        for (const p of [
            {},
            { label: "Rasm", required: true, multiple: true },
            { label: "Rasm", isPaste: false, hideClearable: true, dropAccept: ["PDF"], wrapperClassName: "w" },
            { disabled: true, initial: { file: mk("a.png") } },
            { multiple: true, initial: { files: [mk("a.png"), mk("b.png")] } },
            { multiple: true, hideError: false, required: true },
        ]) {
            const r = mount(p)
            if (p.required) { await submit() }
            snaps.push(clean(r.container.innerHTML))
            r.unmount()
        }
        expect(snaps).toMatchSnapshot()
    })

    it("bitta rasm: siqiladi, forma qiymati compressed fayl", async () => {
        mount()
        act(() => { void state.uploader!.handleChange!(mk("a.png")) })
        await flush()
        expect(state.compress).toHaveBeenCalledTimes(1)
        await submit()
        expect((submitted[0] as F).file?.name).toBe("c-a.png")
        expect(screen.getByText("c-a.png")).toBeTruthy()
    })

    it("multiple: yangi fayllar oldinga qo'shiladi; nonimage siqilmaydi; o'chirish va reset", async () => {
        mount({ multiple: true, initial: { files: [mk("old.png")] } })
        act(() => { void state.uploader!.handleChange!([mk("n.png"), mk("d.pdf", 5, "application/pdf")] as never) })
        await flush()
        await submit()
        expect((submitted[0] as F).files!.map((f) => f.name)).toEqual(["c-n.png", "d.pdf", "old.png"])
        fireEvent.click(document.querySelectorAll("main button")[0]!)
        await submit()
        expect((submitted[1] as F).files!.map((f) => f.name)).toEqual(["d.pdf", "old.png"])
        fireEvent.click(screen.getByText("actions.reset"))
        await submit()
        expect((submitted[2] as F).files).toEqual([])
    })

    it("isCompressed=false: siqmasdan; paste orqali ham", async () => {
        mount({ isCompressed: false })
        act(() => { void state.uploader!.handleChange!(mk("a.png")) })
        await flush()
        expect(state.compress).not.toHaveBeenCalled()
        act(() => { void state.pasteFile!(mk("p.png")) })
        await flush()
        await submit()
        expect((submitted[0] as F).file?.name).toBe("p.png")
    })

    it("siqish xatolari: qisman -> toast, hammasi -> hech narsa; exception -> toast", async () => {
        mount({ multiple: true })
        state.compress.mockImplementation(async (f: File) => (f.name === "bad.png" ? null : mk("ok-" + f.name)))
        act(() => { void state.uploader!.handleChange!([mk("bad.png"), mk("g.png")] as never) })
        await flush()
        expect(state.toastErr).toHaveBeenCalledWith("ui.upload.prepare_failed")
        await submit()
        expect((submitted[0] as F).files!.map((f) => f.name)).toEqual(["ok-g.png"])
        state.toastErr.mockClear()
        state.compress.mockRejectedValue(new Error("x"))
        act(() => { void state.uploader!.handleChange!([mk("z.png")] as never) })
        await flush()
        expect(state.toastErr).toHaveBeenCalledWith("ui.upload.compress_failed")
    })

    it("validatsiya: required, maxLength, jami hajm, bitta fayl hajmi", async () => {
        const r = mount({ required: true })
        await submit()
        expect(submitted).toHaveLength(0)
        r.unmount()
        const r2 = mount({ multiple: true, maxLength: 1, initial: { files: [mk("a"), mk("b")] } })
        await submit()
        expect(submitted).toHaveLength(0)
        r2.unmount()
        const r3 = mount({ multiple: true, maxSize: 1, isCompressed: false, hideError: false, initial: { files: [mk("a", 2 * 1024 * 1024)] } })
        await submit()
        expect(submitted).toHaveLength(0)
        expect(r3.container.textContent).toContain('ui.upload.images_size:{"size":1}')
        r3.unmount()
        const r4 = mount({ maxSize: 1, hideError: false, initial: { file: mk("a", 2 * 1024 * 1024) } })
        await submit()
        expect(submitted).toHaveLength(0)
        expect(r4.container.textContent).toContain('ui.upload.image_size_compressed:{"size":1}')
    })

    it("disabled: handler yo'q", () => {
        mount({ disabled: true })
        expect(state.uploader!.handleChange).toBeUndefined()
        expect(state.pasteDisabled).toBe(true)
    })
})
