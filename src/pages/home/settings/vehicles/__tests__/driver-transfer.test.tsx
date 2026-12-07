// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

const state = vi.hoisted(() => ({
    opts: undefined as undefined | { onError?: (e: unknown) => void },
    calls: [] as { url: string; body: Record<string, unknown> }[],
}))

vi.mock("react-i18next", async (orig) => ({
    ...(await orig<object>()),
    useTranslation: () => ({ t: (k: string, o?: Record<string, unknown>) => (o ? `${k}|${o.driver}|${o.vehicle}` : k) }),
}))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("@/lib/show-form-errors", () => ({ handleFormError: vi.fn() }))
vi.mock("@/hooks/usePost", () => ({ usePost: () => ({ mutate: vi.fn(), isPending: false }) }))
vi.mock("@/hooks/usePatch", () => ({
    usePatch: (opts: { onError?: (e: unknown) => void }) => {
        state.opts = opts
        return {
            mutate: (url: string, fd: FormData) => {
                const body: Record<string, unknown> = {}
                fd.forEach((v, k) => { body[k] = v })
                state.calls.push({ url, body })
            },
            isPending: false,
        }
    },
}))

import DriverTransferDialog from "../driver-transfer-dialog"
import { useVehicleSubmit } from "../use-vehicle-submit"
import { handleFormError } from "@/lib/show-form-errors"

afterEach(() => { cleanup(); state.opts = undefined; state.calls = [] })

const conflict = { response: { status: 409, data: { code: "driver_on_other_vehicle", driver_name: "Ali", vehicle_number: "01A123" } } }

const setup = () =>
    renderHook(() =>
        useVehicleSubmit({ current: { id: 7 }, reset: vi.fn(), clearKey: vi.fn(), closeModal: vi.fn(), refetch: vi.fn() }),
    )

describe("G-36 haydovchi o'tkazish tasdig'i", () => {
    it("409 kelsa tasdiq so'raladi, tasdiqlansa driver_transfer_confirmed yuboriladi", () => {
        const hook = setup()
        act(() => hook.result.current.onSubmit({ truck_number: "01B777", driver: 4 }))
        expect(state.calls[0]?.body.driver_transfer_confirmed).toBeUndefined()

        act(() => state.opts?.onError?.(conflict))
        expect(hook.result.current.transfer).toEqual({ driver_name: "Ali", vehicle_number: "01A123" })

        act(() => hook.result.current.confirmTransfer())
        expect(state.calls[1]?.body).toMatchObject({ driver: "4", driver_transfer_confirmed: "true" })
        expect(hook.result.current.transfer).toBeNull()
    })
    it("boshqa xatolar tasdiq oynasini ochmaydi", () => {
        const hook = setup()
        act(() => state.opts?.onError?.({ response: { status: 400, data: { driver: ["x"] } } }))
        expect(hook.result.current.transfer).toBeNull()
        expect(handleFormError).toHaveBeenCalled()
    })
    it("dialog: matn va tasdiqlash tugmasi", () => {
        const onConfirm = vi.fn()
        render(<DriverTransferDialog transfer={{ driver_name: "Ali", vehicle_number: "01A123" }} pending={false} onConfirm={onConfirm} onCancel={vi.fn()} />)
        expect(screen.getByText("settings.vehicles.driver_transfer_text|Ali|01A123")).toBeTruthy()
        fireEvent.click(screen.getByText("settings.vehicles.driver_transfer_confirm"))
        expect(onConfirm).toHaveBeenCalled()
    })
})
