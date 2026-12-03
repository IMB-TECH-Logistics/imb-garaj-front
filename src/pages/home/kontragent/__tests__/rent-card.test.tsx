// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// CLEAN-44 (H21): RentCard bo'linishidan oldingi xulqni qotiruvchi snapshot + SUBMIT testi.
const state = vi.hoisted(() => ({
    log: [] as string[],
    canEdit: true,
    rents: [] as unknown[],
    getCalls: [] as unknown[][],
    patches: [] as unknown[][],
    opts: {} as Record<string, (...a: unknown[]) => unknown>,
    opened: [] as string[],
    toast: vi.fn(),
    invalidate: vi.fn(),
    pending: false,
}))

vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => { state.log.push("t"); return { t: (k: string, o?: Record<string, unknown>) => (o ? `${k}${JSON.stringify(o)}` : k) } },
}))
vi.mock("sonner", () => ({ toast: { success: (m: string) => state.toast(m), error: (m: string) => state.toast(`E:${m}`) } }))
vi.mock("@tanstack/react-query", async (orig) => ({
    ...(await orig<typeof import("@tanstack/react-query")>()),
    useQueryClient: () => { state.log.push("qc"); return { invalidateQueries: state.invalidate } },
}))
vi.mock("@/constants/useUser", () => ({ useHasAction: (k: string[]) => { state.log.push(`action:${k.join(",")}`); return state.canEdit } }))
vi.mock("@/hooks/useGet", () => ({
    useGet: (url: string, o: unknown) => { state.log.push(`get:${url}`); state.getCalls.push([url, o]); return { data: state.rents } },
}))
vi.mock("@/hooks/useModal", () => ({ useModal: (k: string) => { state.log.push(`modal:${k}`); return { openModal: () => state.opened.push(k) } } }))
vi.mock("@/hooks/usePatch", () => ({
    usePatch: (o: Record<string, (...a: unknown[]) => unknown>) => {
        state.log.push("patch"); state.opts = o
        return { mutate: (...a: unknown[]) => state.patches.push(a), isPending: state.pending }
    },
}))
vi.mock("@/components/custom/modal", () => ({
    default: (p: { modalKey: string; title: string; size?: string; children: ReactNode }) => <section data-modal={`${p.modalKey}|${p.title}|${p.size}`}>{p.children}</section>,
}))
vi.mock("@/components/custom/delete-modal", () => ({
    default: (p: { path: string; id?: number; name: string; modalKey: string; disableRefetch?: boolean; onSuccessAction: () => void }) => (
        <button type="button" data-del={`${p.path}|${p.id}|${p.name}|${p.modalKey}|${p.disableRefetch}`} onClick={p.onSuccessAction}>del-ok</button>
    ),
}))
vi.mock("../rent-add-form", () => ({ AddRentForm: (p: { kontragentId: number }) => <i data-add={p.kontragentId} /> }))
vi.mock("../rent-edit-form", () => ({
    RentEditForm: (p: { rent: { id: number } | null; onDone: () => void }) => <button type="button" data-edit={p.rent?.id ?? "null"} onClick={p.onDone}>done</button>,
}))

import { RentCard } from "../rent-card"

const row = { id: 2, name: "Kontr", dividend_share: "25" } as never
const rents = [
    { id: 5, plate: "01A", part: "head", monthly_usd: "1000", vat_percent: "12", since: "2026-03-01T00:00:00", price_usd: "20000" },
    { id: 6, plate: "02B", part: "trailer", monthly_usd: "500.5", vat_percent: "0", since: null, price_usd: "0" },
]
const dump = (c: HTMLElement) => c.innerHTML.replace(/id="[^"]*"|aria-[a-z]+="[^"]*"|for="[^"]*"|data-state="[^"]*"/g, "")

beforeEach(() => {
    Object.assign(state, { log: [], canEdit: true, rents, getCalls: [], patches: [], opened: [], opts: {}, pending: false })
    state.toast.mockClear(); state.invalidate.mockClear()
})
afterEach(cleanup)

describe("RentCard (CLEAN-44 H21)", () => {
    it("snapshot: ijarachilar bilan (tahrirlash huquqi)", () => {
        expect(dump(render(<RentCard row={row} />).container)).toMatchSnapshot()
    })
    it("snapshot: bo'sh ro'yxat", () => {
        state.rents = []
        expect(dump(render(<RentCard row={row} />).container)).toMatchSnapshot()
    })
    it("snapshot: huquqsiz", () => {
        state.canEdit = false
        expect(dump(render(<RentCard row={row} />).container)).toMatchSnapshot()
    })
    it("hook va GET tartibi", () => {
        render(<RentCard row={row} />)
        expect(state.log.slice(0, 8)).toEqual(["t", "qc", "action:kontragent_control,investor_control,fin_report_control", "get:kontragent/vehicle-rents", "modal:vehicle-rent-price", "modal:vehicle-rent-add", "modal:vehicle-rent-delete", "patch"])
        expect(state.getCalls).toEqual([["kontragent/vehicle-rents", { params: { kontragent: 2 } }]])
    })
    it("SUBMIT: ulush o'zgarsa Saqlash -> PATCH kontragent/2 {dividend_share}; onSuccess/onError", () => {
        const { container } = render(<RentCard row={row} />)
        expect(screen.queryByText("actions.save")).toBeNull()
        fireEvent.change(container.querySelector("input[type=number]") as HTMLElement, { target: { value: "40" } })
        fireEvent.click(screen.getByText("actions.save"))
        expect(state.patches).toEqual([["kontragent/2", { dividend_share: 40 }]])
        state.opts.onSuccess?.()
        expect(state.toast).toHaveBeenCalledWith("messages.success_edit")
        expect(state.invalidate).toHaveBeenCalled()
        state.opts.onError?.(new Error("x"))
        expect(String(state.toast.mock.lastCall?.[0])).toMatch(/^E:/)
        expect(dump(container)).toMatchSnapshot()
    })
    it("tahrirlash/o'chirish/qo'shish tugmalari: modal va tanlangan qator", () => {
        const { container } = render(<RentCard row={row} />)
        fireEvent.click(screen.getByText("fin_report.rent_card.add"))
        fireEvent.click(screen.getAllByLabelText("actions.edit")[1] as HTMLElement)
        expect(container.querySelector("[data-edit]")?.getAttribute("data-edit")).toBe("6")
        fireEvent.click(screen.getAllByLabelText("actions.delete")[0] as HTMLElement)
        expect(state.opened).toEqual(["vehicle-rent-add", "vehicle-rent-price", "vehicle-rent-delete"])
        expect(dump(container)).toMatchSnapshot()
        fireEvent.click(container.querySelector("[data-edit]") as HTMLElement)
        expect(container.querySelector("[data-edit]")?.getAttribute("data-edit")).toBe("null")
        fireEvent.click(screen.getByText("del-ok"))
        expect(state.invalidate).toHaveBeenCalled()
    })
    it("ulush props o'zgarganda input yangilanadi (useEffect)", () => {
        const { container, rerender } = render(<RentCard row={row} />)
        rerender(<RentCard row={{ id: 2, name: "Kontr", dividend_share: "60" } as never} />)
        expect((container.querySelector("input[type=number]") as HTMLInputElement).value).toBe("60")
    })
})
