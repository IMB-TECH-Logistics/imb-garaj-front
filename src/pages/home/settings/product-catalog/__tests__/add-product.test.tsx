// @vitest-environment jsdom
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { WAREHOUSE_PRODUCTS, WAREHOUSE_UNITS } from "@/constants/api-endpoints"
import { useGlobalStore } from "@/store/global-store"

// CLEAN-44 (H17): AddProductModal bo'linishidan oldingi xulqni qotiruvchi snapshot + submit testi.
const state = vi.hoisted(() => ({
    units: undefined as unknown,
    loading: false,
    calls: [] as unknown[][],
    opts: [] as { onSuccess: () => void; onError: (e: unknown) => void }[],
    closeModal: vi.fn(),
    refetch: vi.fn(),
    invalidate: vi.fn(),
    toast: vi.fn(),
    formError: vi.fn(),
}))

vi.mock("@/hooks/useGet", () => ({ useGet: () => ({ data: state.units, isLoading: state.loading }) }))
vi.mock("@/hooks/usePost", () => ({
    usePost: (o: never) => { state.opts.push(o); return { mutate: (...a: unknown[]) => state.calls.push(["post", ...a]), isPending: false } },
}))
vi.mock("@/hooks/usePatch", () => ({
    usePatch: () => ({ mutate: (...a: unknown[]) => state.calls.push(["patch", ...a]), isPending: false }),
}))
vi.mock("@/hooks/useModal", () => ({ useModal: () => ({ isOpen: true, openModal: vi.fn(), closeModal: state.closeModal }) }))
vi.mock("@tanstack/react-query", async (orig) => ({
    ...(await orig<typeof import("@tanstack/react-query")>()),
    useQueryClient: () => ({ refetchQueries: state.refetch, invalidateQueries: state.invalidate }),
}))
vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => ({ t: (k: string) => k }),
}))
vi.mock("sonner", () => ({ toast: { success: (m: string) => state.toast(m), error: vi.fn() } }))
vi.mock("@/lib/show-form-errors", () => ({ handleFormError: (e: unknown) => state.formError(e) }))

import AddProductModal from "../add-product"

vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} })

const units = [{ id: 1, name: "dona" }, { id: 2, name: "litr" }]
const setProduct = (p?: Record<string, unknown>) => useGlobalStore.setState({ dataMap: p ? { [WAREHOUSE_PRODUCTS]: p } : {} })
const clean = (s: string) => s.replace(/id="[^"]*"|aria-[a-z]+="[^"]*"|for="[^"]*"/g, "")
const serialized = {
    id: 9, name: " Shina 295 ", unit: 1, is_serialized: true, min_quantity: "4.00", tire_km_limit: 80000, serial_prefix: " SH- ",
    life_years: 2, life_months: 0, life_days: 15, service_years: 1, service_months: 6, service_days: 0,
}
const plain = { id: 10, name: "Moy", unit: 2, is_serialized: false, min_quantity: "10", tire_km_limit: null, serial_prefix: "ignored", life_years: 0, life_months: 0, life_days: 0, service_years: 0, service_months: 0, service_days: 0 }

beforeEach(() => {
    Object.assign(state, { units, loading: false, calls: [], opts: [] })
    for (const f of [state.closeModal, state.refetch, state.invalidate, state.toast, state.formError]) f.mockClear()
})
afterEach(() => cleanup())

describe("AddProductModal render", () => {
    it("yangi, birliklar yuklanmoqda", () => { state.units = undefined; state.loading = true; setProduct(); const { container } = render(<AddProductModal />); expect(clean(container.innerHTML)).toMatchSnapshot() })
    it("yangi, bo'sh forma", () => { setProduct(); const { container } = render(<AddProductModal />); expect(clean(container.innerHTML)).toMatchSnapshot() })
    it("tahrir: seriyali (prefiks maydoni, birlik suffiksi)", () => { setProduct(serialized); const { container } = render(<AddProductModal />); expect(clean(container.innerHTML)).toMatchSnapshot() })
    it("tahrir: oddiy (seriyasiz)", () => { setProduct(plain); const { container } = render(<AddProductModal />); expect(clean(container.innerHTML)).toMatchSnapshot() })
    it("switch: seriyali qilinganda prefiks maydoni chiqadi", () => {
        setProduct(plain)
        const { container } = render(<AddProductModal />)
        fireEvent.click(container.querySelector("button[role=switch]")!)
        expect(clean(container.innerHTML)).toMatchSnapshot()
    })
})

describe("AddProductModal SUBMIT", () => {
    const submit = async (p?: Record<string, unknown>) => {
        setProduct(p)
        const { container } = render(<AddProductModal />)
        fireEvent.submit(container.querySelector("form")!)
        await waitFor(() => expect(state.calls.length).toBe(1))
        return state.calls
    }
    it("tahrir seriyali: PATCH tanasi", async () => { expect(await submit(serialized)).toMatchSnapshot() })
    it("tahrir oddiy: PATCH tanasi (prefikssiz, km null)", async () => { expect(await submit(plain)).toMatchSnapshot() })
    it("yangi: POST tanasi", async () => { expect(await submit({ ...serialized, id: undefined })).toMatchSnapshot() })
    it("bo'sh forma yuborilmaydi", async () => {
        setProduct()
        const { container } = render(<AddProductModal />)
        fireEvent.submit(container.querySelector("form")!)
        await new Promise((r) => setTimeout(r, 50))
        expect(state.calls).toEqual([])
    })
    it("onSuccess (tahrir) va onError", () => {
        setProduct(serialized)
        render(<AddProductModal />)
        state.opts[0]!.onSuccess()
        expect(state.toast).toHaveBeenCalledWith("messages.success_edit")
        expect(state.closeModal).toHaveBeenCalledTimes(1)
        expect(state.refetch).toHaveBeenCalledWith({ queryKey: [WAREHOUSE_PRODUCTS] })
        expect(state.invalidate).toHaveBeenCalledWith({ queryKey: [WAREHOUSE_UNITS] })
        expect(useGlobalStore.getState().dataMap[WAREHOUSE_PRODUCTS]).toBeUndefined()
        const err = { response: { status: 400 } }
        state.opts[0]!.onError(err)
        expect(state.formError).toHaveBeenCalledWith(err)
    })
    it("onSuccess (yangi)", () => {
        setProduct()
        render(<AddProductModal />)
        state.opts[0]!.onSuccess()
        expect(state.toast).toHaveBeenCalledWith("messages.success_add")
    })
})
