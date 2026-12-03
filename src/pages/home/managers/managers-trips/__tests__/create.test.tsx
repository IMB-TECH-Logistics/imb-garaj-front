// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// CLEAN-44 (H21): CreateManagerTrips bo'linishidan oldingi xulqni qotiruvchi snapshot + SUBMIT testi.
const state = vi.hoisted(() => ({
    log: [] as string[],
    id: "3" as string | undefined,
    item: undefined as undefined | Record<string, unknown>,
    gets: {} as Record<string, unknown>,
    getCalls: [] as unknown[][],
    posts: [] as unknown[][],
    patches: [] as unknown[][],
    opts: {} as Record<string, Record<string, (...a: unknown[]) => unknown>>,
    toast: vi.fn(),
    invalidate: vi.fn(),
    closeModal: vi.fn(),
    formErr: vi.fn(),
    resolverOpts: [] as unknown[],
    driverField: undefined as undefined | { value: unknown; onChange: (v: unknown) => void },
    form: undefined as undefined | { setValue: (n: string, v: unknown) => void; getValues: () => Record<string, unknown> },
    parts: undefined as undefined | Record<string, (...a: never[]) => void>,
    partProps: {} as Record<string, unknown>,
}))

vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => { state.log.push("t"); return { t: (k: string) => k } },
}))
vi.mock("sonner", () => ({ toast: { success: (m: string) => state.toast(m) } }))
vi.mock("@tanstack/react-query", async (orig) => ({
    ...(await orig<typeof import("@tanstack/react-query")>()),
    useQueryClient: () => { state.log.push("qc"); return { invalidateQueries: state.invalidate } },
}))
vi.mock("@tanstack/react-router", () => ({ useParams: () => { state.log.push("params"); return { id: state.id } } }))
vi.mock("@/hooks/useModal", () => ({ useModal: (k: string) => { state.log.push(`modal:${k}`); return { closeModal: state.closeModal } } }))
vi.mock("@/store/global-store", () => ({ useGlobalStore: () => { state.log.push("store"); return { getData: () => state.item } } }))
vi.mock("@/hooks/useGet", () => ({
    useGet: (url: string, o: unknown) => { state.log.push(`get:${url}`); state.getCalls.push([url, o]); return { data: state.gets[url] } },
}))
vi.mock("@/hooks/usePost", () => ({
    usePost: (o: Record<string, (...a: unknown[]) => unknown>) => { state.log.push("usePost"); state.opts.post = o; return { mutate: (...a: unknown[]) => state.posts.push(a), isPending: false } },
}))
vi.mock("@/hooks/usePatch", () => ({
    usePatch: (o: Record<string, (...a: unknown[]) => unknown>) => { state.log.push("usePatch"); state.opts.patch = o; return { mutate: (...a: unknown[]) => state.patches.push(a), isPending: false } },
}))
vi.mock("@/lib/show-form-errors", () => ({ handleFormError: (...a: unknown[]) => state.formErr(...a) }))
vi.mock("@/lib/today-iso", () => ({ todayIso: () => "2026-12-01" }))
vi.mock("@/lib/form-schemas/r10b", () => ({
    managersTripResolver: (_t: unknown, get: () => unknown) => { state.log.push("resolver"); return async (values: unknown) => { state.resolverOpts.push(get()); return { values, errors: {} } } },
}))
vi.mock("@/components/ui/button", () => ({
    Button: (p: { loading?: boolean; children: ReactNode }) => <button data-loading={String(!!p.loading)}>{p.children}</button>,
}))
vi.mock("@/components/form/combobox", async () => {
    const { useController } = await import("react-hook-form")
    return {
        FormCombobox: (p: { control: never; name: string; options: unknown[]; labelKey: string; valueKey: string; label: string; required?: boolean }) => {
            const { field } = useController({ control: p.control, name: p.name as never })
            state.driverField = field as never
            return <i data-val={String(field.value)} data-combo={`${p.name}|${JSON.stringify(p.options)}|${p.labelKey}|${p.valueKey}|${p.label}|${p.required}`} />
        },
    }
})
vi.mock("@/components/form/date-picker", () => ({
    FormDatePicker: (p: { name: string; label: string; required?: boolean; fullWidth?: boolean }) => <i data-date={`${p.name}|${p.label}|${p.required}|${p.fullWidth}`} />,
}))
vi.mock("@/components/form/number-input", () => ({
    FormNumberInput: (p: { name: string; label: string; required?: boolean; decimalScale?: number; allowNegative?: boolean; thousandSeparator?: string; placeholder?: string; isAllowed?: (v: { floatValue?: number }) => boolean; control: { _formValues: Record<string, unknown> } }) => {
        state.form = state.form ?? (p.control as never)
        return <i data-num={`${p.name}|${p.label}|${p.required}|${p.decimalScale}|${p.allowNegative}|${p.thousandSeparator}|${p.placeholder}|${p.isAllowed ? [p.isAllowed({}), p.isAllowed({ floatValue: 5 }), p.isAllowed({ floatValue: 1e9 })].join(",") : ""}`} />
    },
}))
vi.mock("../create-parts", async (orig) => ({
    ...(await orig<typeof import("../create-parts")>()),
    MileageImage: (p: { image: unknown; hasMileage: unknown; name: string; onRemove: (n: string) => void }) => { state.partProps.mileage = p; return <i data-mi={`${p.name}|${String(p.image)}|${String(p.hasMileage)}`} /> },
    TripEndSection: (p: { minEndDate?: Date; endImage: unknown; endMileage: unknown; removeImage: (n: string) => void }) => { state.partProps.end = p; return <i data-end={`${p.minEndDate?.getTime()}|${String(p.endImage)}|${String(p.endMileage)}`} /> },
    DriverChangeDialogs: (p: { driverAsk: unknown; handoverInfo: boolean; confirmDriverFix: () => void; chooseHandover: () => void }) => { state.partProps.dlg = p; return <i data-dlg={`${!!p.driverAsk}|${p.handoverInfo}`} /> },
}))

import CreateManagerTrips from "../create"

const startData = { end_mileage: 1000, end_fuel: "50.5", end_mileage_image: "http://img/1.png" }
const drivers = { results: [{ id: 1, first_name: "Ali", last_name: "Valiyev" }, { id: 2, first_name: "Sher" }] }
const dump = (c: HTMLElement) => c.innerHTML.replace(/id="[^"]*"|aria-[a-z]+="[^"]*"|for="[^"]*"/g, "")
const submit = async (c: HTMLElement) => { await act(async () => { fireEvent.submit(c.querySelector("form") as HTMLElement) }); await new Promise((r) => setTimeout(r, 20)) }
const fd = (f: unknown) => [...(f as FormData).entries()].map(([k, v]) => [k, v instanceof File ? `File:${v.name}` : v])
const editItem = { id: 11, driver: 1, vehicle: 3, start: "2026-11-01", start_mileage: 500, start_fuel: 10, end_mileage: 800 }

beforeEach(() => {
    Object.assign(state, {
        log: [], id: "3", item: undefined, gets: { "manager/trips/start-data": startData, "users/drivers": drivers },
        getCalls: [], posts: [], patches: [], opts: {}, resolverOpts: [], form: undefined, partProps: {},
    })
    for (const f of [state.toast, state.invalidate, state.closeModal, state.formErr]) f.mockClear()
})
afterEach(cleanup)

describe("CreateManagerTrips (CLEAN-44 H21)", () => {
    it("snapshot: yangi reys (start-data bilan to'lgan)", () => {
        expect(dump(render(<CreateManagerTrips />).container)).toMatchSnapshot()
    })
    it("snapshot: yangi reys, start-data yo'q", () => {
        state.gets = { "users/drivers": drivers }
        expect(dump(render(<CreateManagerTrips />).container)).toMatchSnapshot()
    })
    it("snapshot: tahrir", () => {
        state.item = editItem
        expect(dump(render(<CreateManagerTrips />).container)).toMatchSnapshot()
    })
    it("hook va GET tartibi", () => {
        render(<CreateManagerTrips />)
        expect(state.log.slice(0, 11)).toEqual(["t", "params", "modal:manager/trips", "qc", "store", "resolver", "get:manager/trips/start-data", "get:users/drivers", "usePost", "usePatch", "t"].slice(0, 11))
        expect(state.getCalls.slice(0, 2)).toEqual([
            ["manager/trips/start-data", { params: { vehicle_id: "3" }, enabled: true, options: { staleTime: 0, gcTime: 0, refetchOnMount: "always" } }],
            ["users/drivers", { params: { page_size: 10000 } }],
        ])
        cleanup(); state.getCalls = []; state.item = editItem
        render(<CreateManagerTrips />)
        expect((state.getCalls[0]?.[1] as { enabled: boolean }).enabled).toBe(false)
    })
    it("SUBMIT yaratish: POST manager/trips FormData; resolver opts", async () => {
        const { container } = render(<CreateManagerTrips />)
        await submit(container)
        expect(state.patches).toEqual([])
        expect(state.posts).toHaveLength(1)
        expect(state.posts[0]?.[0]).toBe("manager/trips")
        expect(fd(state.posts[0]?.[1])).toMatchSnapshot()
        expect(state.resolverOpts.at(-1)).toMatchSnapshot()
        state.opts.post?.onSuccess?.()
        expect(state.invalidate).toHaveBeenCalledWith({ queryKey: ["manager/trips"] })
        expect(state.toast).toHaveBeenCalledWith("messages.success_add")
        expect(state.closeModal).toHaveBeenCalled()
        const e = new Error("e")
        state.opts.patch?.onError?.(e)
        expect(state.formErr.mock.calls[0]?.[0]).toBe(e)
    })
    it("SUBMIT tahrir: haydovchi o'zgarmasa PATCH; o'zgarsa so'raladi, fix/handover", async () => {
        state.item = editItem
        const a = render(<CreateManagerTrips />)
        await submit(a.container)
        expect(state.patches).toHaveLength(1)
        expect(state.patches[0]?.[0]).toBe("manager/trips/11")
        expect(fd(state.patches[0]?.[1])).toMatchSnapshot()
        expect(state.resolverOpts.at(-1)).toMatchSnapshot()
        state.opts.patch?.onSuccess?.()
        expect(state.toast).toHaveBeenCalledWith("messages.success_edit")
        cleanup(); state.patches = []
        const b = render(<CreateManagerTrips />)
        await act(async () => { state.driverField?.onChange(2) })
        await submit(b.container)
        expect(state.patches).toEqual([])
        expect(b.container.querySelector("[data-dlg]")?.getAttribute("data-dlg")).toBe("true|false")
        await act(async () => { (state.partProps.dlg as { confirmDriverFix: () => void }).confirmDriverFix() })
        expect(state.patches[0]?.[0]).toBe("manager/trips/11")
        expect(fd(state.patches[0]?.[1])).toMatchSnapshot()
        expect(b.container.querySelector("[data-dlg]")?.getAttribute("data-dlg")).toBe("false|false")
        await act(async () => { state.driverField?.onChange(2) })
        await submit(b.container)
        await act(async () => { (state.partProps.dlg as { chooseHandover: () => void }).chooseHandover() })
        expect(b.container.querySelector("[data-dlg]")?.getAttribute("data-dlg")).toBe("false|true")
        expect(state.driverField?.value).toBe(1)
    })
    it("rasm o'chirish va start-data effekti: setValue", () => {
        const { container } = render(<CreateManagerTrips />)
        expect(container.querySelector("[data-mi]")?.getAttribute("data-mi")).toBe("start_mileage_image|http://img/1.png|1000")
        act(() => { (state.partProps.mileage as { onRemove: (n: string) => void }).onRemove("start_mileage_image") })
        expect(container.querySelector("[data-mi]")?.getAttribute("data-mi")).toBe("start_mileage_image|null|1000")
        expect(screen.getByText("actions.save")).toBeTruthy()
    })
})
