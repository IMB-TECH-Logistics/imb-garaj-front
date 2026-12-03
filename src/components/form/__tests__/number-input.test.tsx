// @vitest-environment jsdom
import { cleanup, createEvent, fireEvent, render } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { useForm } from "react-hook-form"
import type { NumericFormatProps } from "react-number-format"

vi.mock("react-i18next", async (orig) => ({
    ...(await orig<object>()),
    useTranslation: () => ({ t: (k: string, o?: object) => (o ? `${k}${JSON.stringify(o)}` : k) }),
}))

import { FormNumberInput } from "../number-input"

type F = { amount: string }
let submitted: unknown[] = []
let latest: () => unknown = () => undefined

function Harness(p: Partial<NumericFormatProps> & { label?: string; required?: boolean; hideError?: boolean; initial?: string; wrapperClassName?: string }) {
    const { initial, label, required, hideError, wrapperClassName, ...rest } = p
    const form = useForm<F>({ defaultValues: { amount: initial ?? "" } })
    latest = () => form.getValues("amount")
    return (
        <form onSubmit={form.handleSubmit((v) => { submitted.push(v) })}>
            <FormNumberInput<F> {...rest} control={form.control} name="amount" label={label} required={required} hideError={hideError} wrapperClassName={wrapperClassName} />
            <output data-testid="v">{String(form.watch("amount"))}</output>
        </form>
    )
}

const setup = (p: Parameters<typeof Harness>[0] = {}) => {
    submitted = []
    const r = render(<Harness {...p} />)
    const input = r.container.querySelector("input") as HTMLInputElement
    const form = r.container.querySelector("form") as HTMLFormElement
    return { r, input, form }
}
const type = (el: HTMLInputElement, text: string) => {
    fireEvent.change(el, { target: { value: text } })
}
// Klaviatura: keyDown (preventDefault bo'lmasa) + o'zgarish
const key = (el: HTMLInputElement, k: string, opts: { pos?: number; mod?: boolean } = {}) => {
    const p = opts.pos ?? el.value.length
    el.setSelectionRange(p, p)
    const ev = createEvent.keyDown(el, { key: k, ctrlKey: !!opts.mod })
    fireEvent(el, ev)
    if (!ev.defaultPrevented && /^\d$/.test(k)) {
        const v = el.value
        fireEvent.change(el, { target: { value: v.slice(0, p) + k + v.slice(p) } })
    }
    return ev.defaultPrevented
}
const paste = (el: HTMLInputElement, text: string) => {
    const ev = createEvent.paste(el, { clipboardData: { getData: () => text } })
    fireEvent(el, ev)
    return ev.defaultPrevented
}
const snap = (c: HTMLElement, input: HTMLInputElement) => `${c.innerHTML}\n@@ value=${input.value} form=${JSON.stringify(latest())}`

afterEach(cleanup)

describe("FormNumberInput render snapshot", () => {
    it("oddiy", () => {
        const { r, input } = setup({})
        expect(snap(r.container, input)).toMatchSnapshot()
    })
    it("label+required+placeholder+className", () => {
        const { r, input } = setup({ label: "Summa", required: true, className: "xx", wrapperClassName: "ww" })
        expect(snap(r.container, input)).toMatchSnapshot()
    })
    it("boshlang'ich qiymat, disabled, decimalSeparator", () => {
        const { r, input } = setup({ initial: "1234567", disabled: true, decimalSeparator: "," })
        expect(snap(r.container, input)).toMatchSnapshot()
    })
    it("butun (decimalScale=0)", () => {
        const { r, input } = setup({ decimalScale: 0, initial: "1500" })
        expect(snap(r.container, input)).toMatchSnapshot()
    })
    it("kasr (decimalScale=2)", () => {
        const { r, input } = setup({ decimalScale: 2, initial: "1500.5" })
        expect(snap(r.container, input)).toMatchSnapshot()
    })
    it("majburiy xato matni (submit)", async () => {
        const { r, form, input } = setup({ label: "Summa", required: true })
        fireEvent.submit(form)
        await new Promise((res) => setTimeout(res, 20))
        expect(snap(r.container, input)).toMatchSnapshot()
    })
    it("hideError", async () => {
        const { r, form, input } = setup({ label: "Summa", required: true, hideError: true })
        fireEvent.submit(form)
        await new Promise((res) => setTimeout(res, 20))
        expect(snap(r.container, input)).toMatchSnapshot()
    })
})

describe("FormNumberInput oddiy kiritish", () => {
    it("change ketma-ketligi va blur", () => {
        const { input, r } = setup({})
        const out: string[] = []
        for (const t of ["1", "12", "1234", "1234567", "12.5", "", "abc", "99"]) {
            type(input, t)
            out.push(`${input.value}|${String(latest())}`)
        }
        fireEvent.blur(input)
        out.push(input.value)
        expect(out).toMatchSnapshot()
        expect(r.getByTestId("v").textContent).toBe("99")
    })
    it("props.onFocus/onBlur/onChange o'tkaziladi", () => {
        const onBlur = vi.fn(), onFocus = vi.fn(), onChange = vi.fn()
        const { input } = setup({ onBlur, onFocus, onChange })
        fireEvent.focus(input)
        type(input, "5")
        fireEvent.blur(input)
        expect([onFocus.mock.calls.length, onChange.mock.calls.length, onBlur.mock.calls.length]).toMatchSnapshot()
    })
})

describe("FormNumberInput butun summa (decimalScale=0)", () => {
    it("nuqta kiritish rad etiladi, xato chiqadi, yozganda tozalanadi", () => {
        const { input, r } = setup({ decimalScale: 0 })
        type(input, "1500")
        const a = snap(r.container, input)
        type(input, "1500.5")
        const b = snap(r.container, input)
        type(input, "15001")
        const c = snap(r.container, input)
        expect([a, b, c]).toMatchSnapshot()
    })
    it("vergul tugmasi: minglik / kasr urinishi", () => {
        const { input, r } = setup({ decimalScale: 0 })
        const out: string[] = []
        for (const k of ["1", ",", "5", "0", "0"]) {
            const pd = key(input, k)
            out.push(`${k}:${pd}:${input.value}:${String(latest())}`)
        }
        out.push(snap(r.container, input))
        key(input, ",")
        out.push(snap(r.container, input))
        key(input, "7")
        out.push(snap(r.container, input))
        expect(out).toMatchSnapshot()
    })
    it("vergul oxirida emas / modifier / backspace / raqam o'rtada", () => {
        const { input, r } = setup({ decimalScale: 0, initial: "1500" })
        const out: string[] = []
        out.push(String(key(input, ",", { pos: 1 })))
        out.push(snap(r.container, input))
        out.push(String(key(input, ",", { mod: true })))
        key(input, "Backspace")
        key(input, "3", { pos: 0 })
        out.push(snap(r.container, input))
        expect(out).toMatchSnapshot()
    })
    it("paste: kasrli/nuqtali/oddiy", () => {
        const cases = ["1 500 000,5", "12.50", "1,500,000", "abc,d", "123", "1,5,5"]
        const out: string[] = []
        for (const t of cases) {
            cleanup()
            const { input, r } = setup({ decimalScale: 0, initial: "9" })
            input.setSelectionRange(1, 1)
            const pd = paste(input, t)
            out.push(`${t}=>${pd}\n${snap(r.container, input)}`)
        }
        expect(out).toMatchSnapshot()
    })
    it("blur: nuqta bilan tugagan qiymat normallashadi, tugallanmagan vergul xato", () => {
        const { input, r } = setup({ decimalScale: 0 })
        const out: string[] = []
        key(input, "1"); key(input, ","); fireEvent.blur(input)
        out.push(snap(r.container, input))
        type(input, "12.")
        fireEvent.blur(input)
        out.push(snap(r.container, input))
        type(input, "12.00")
        fireEvent.blur(input)
        out.push(snap(r.container, input))
        expect(out).toMatchSnapshot()
    })
    it("xato turganda submit bloklanadi", async () => {
        const { input, form } = setup({ decimalScale: 0 })
        type(input, "5")
        fireEvent.submit(form)
        await new Promise((res) => setTimeout(res, 20))
        const ok = submitted.length
        type(input, "5.5")
        fireEvent.submit(form)
        await new Promise((res) => setTimeout(res, 20))
        expect([ok, submitted.length]).toMatchSnapshot()
    })
    it("props.isAllowed ishlaydi", () => {
        const isAllowed = vi.fn(() => false)
        const { input } = setup({ decimalScale: 0, isAllowed })
        type(input, "12")
        expect([input.value, isAllowed.mock.calls.length > 0]).toMatchSnapshot()
    })
})

describe("FormNumberInput kasrli (decimalScale=2)", () => {
    it("nuqta/vergul tugmasi ketma-ketliklari", () => {
        const { input, r } = setup({ decimalScale: 2 })
        const out: string[] = []
        for (const k of ["1", "5", ",", "2", "5", "7", ",", "."]) {
            const pd = key(input, k)
            out.push(`${k}:${pd}:${input.value}:${String(latest())}`)
        }
        out.push(snap(r.container, input))
        expect(out).toMatchSnapshot()
    })
    it("minglik vergul (1,500,000) va noaniq (1,500)", () => {
        const out: string[] = []
        for (const seq of [["1", ",", "5", "0", "0", ",", "0", "0", "0"], ["1", ",", "5", "0", "0"], ["1", ".", "0", ".", "0"]]) {
            cleanup()
            const { input, r } = setup({ decimalScale: 2 })
            const steps = seq.map((k) => `${k}:${key(input, k)}:${input.value}`)
            fireEvent.blur(input)
            out.push(steps.join(" ") + "\n" + snap(r.container, input))
        }
        expect(out).toMatchSnapshot()
    })
    it("focus/blur: ko'rsatilgan xato va overScale", () => {
        const { input, r } = setup({ decimalScale: 2, initial: "1.234" })
        const out: string[] = []
        out.push(snap(r.container, input))
        fireEvent.focus(input)
        out.push(snap(r.container, input))
        fireEvent.blur(input)
        out.push(snap(r.container, input))
        expect(out).toMatchSnapshot()
    })
    it("backspace, modifier, o'rtada raqam", () => {
        const { input, r } = setup({ decimalScale: 2, initial: "15.5" })
        const out: string[] = []
        out.push(String(key(input, ",", { pos: 1 })))
        out.push(String(key(input, ",", { mod: true })))
        key(input, "Backspace")
        key(input, "7", { pos: 0 })
        out.push(snap(r.container, input))
        expect(out).toMatchSnapshot()
    })
    it("paste: turli matnlar", () => {
        const out: string[] = []
        for (const t of ["12.5", "1 500,75", "1,500", "1.234", "abc", "99", "1,500,000"]) {
            cleanup()
            const { input, r } = setup({ decimalScale: 2, initial: "7" })
            input.setSelectionRange(1, 1)
            const pd = paste(input, t)
            out.push(`${t}=>${pd}\n${snap(r.container, input)}`)
        }
        expect(out).toMatchSnapshot()
    })
    it("submit: xato bo'lsa bloklanadi va xato ko'rsatiladi; to'g'ri bo'lsa o'tadi", async () => {
        const out: unknown[] = []
        for (const seq of [["1", "2"], ["1", ",", "5"], ["1", ","], ["1", ".", "2", "5", "7"]]) {
            cleanup()
            const { input, form, r } = setup({ decimalScale: 2 })
            seq.forEach((k) => key(input, k))
            fireEvent.submit(form)
            await new Promise((res) => setTimeout(res, 20))
            out.push([seq.join(""), submitted.length, snap(r.container, input)])
        }
        expect(out).toMatchSnapshot()
    })
    it("props.onFocus/onChange/onBlur/onKeyDown/onPaste o'tkaziladi, onValueChange bo'sh -> holat tozalanadi", () => {
        const f = vi.fn(), c = vi.fn(), b = vi.fn(), kd = vi.fn(), pa = vi.fn()
        const { input, r } = setup({ decimalScale: 2, onFocus: f, onChange: c, onBlur: b, onKeyDown: kd, onPaste: pa })
        fireEvent.focus(input)
        key(input, "1"); key(input, ","); type(input, ""); key(input, "5")
        paste(input, "3.5")
        fireEvent.blur(input)
        expect([f.mock.calls.length, c.mock.calls.length, b.mock.calls.length, kd.mock.calls.length, pa.mock.calls.length, snap(r.container, input)]).toMatchSnapshot()
    })
    it("decimalSeparator berilsa kasr rejimi o'chadi", () => {
        const { input, r } = setup({ decimalScale: 2, decimalSeparator: "," })
        key(input, "1"); key(input, ","); key(input, "5")
        expect(snap(r.container, input)).toMatchSnapshot()
    })
})
