// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// G-87: bank yozuvini o'chirishda sabab majburiy; sabab DELETE tanasida yuboriladi.
const state = vi.hoisted(() => ({
    deleteCalls: [] as unknown[][],
    close: vi.fn(),
    toast: vi.fn(),
    formErr: vi.fn(),
    fail: false,
}))

vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => ({ t: (k: string) => k }),
}))
vi.mock("sonner", () => ({ toast: { success: (m: string) => state.toast(m) } }))
vi.mock("@/hooks/useModal", () => ({ useModal: () => ({ closeModal: state.close }) }))
vi.mock("@/lib/show-form-errors", () => ({ handleFormError: (e: unknown) => state.formErr(e) }))
vi.mock("@/lib/tenant-scope", () => ({
    useTenantRequest: () => ({ scope: null }),
    withWriteTenant: (_u: string, _s: unknown, c: unknown) => c,
}))
vi.mock("@/hooks/useDelete", () => ({
    deleteRequest: (url: string, config: unknown) => {
        state.deleteCalls.push([url, config])
        return state.fail ? Promise.reject(new Error("x")) : Promise.resolve({})
    },
}))
vi.mock("@/components/custom/modal", () => ({
    default: (p: { modalKey: string; children: ReactNode }) => <section data-k={p.modalKey}>{p.children}</section>,
}))
vi.mock("@/components/ui/dialog", () => ({
    DialogHeader: (p: { children: ReactNode }) => <header>{p.children}</header>,
    DialogTitle: (p: { children: ReactNode }) => <h2>{p.children}</h2>,
    DialogDescription: (p: { children: ReactNode }) => <p>{p.children}</p>,
    DialogFooter: (p: { children: ReactNode }) => <footer>{p.children}</footer>,
}))

import BankDeleteModal from "../delete-modal"

const mount = () =>
    render(
        <QueryClientProvider client={new QueryClient()}>
            <BankDeleteModal modalKey="bank-delete" path="checkout/bank/transactions" id={7} name="1 000 · X" refetchKeys={["a"]} />
        </QueryClientProvider>,
    )

describe("BankDeleteModal (G-87)", () => {
    beforeEach(() => {
        state.deleteCalls = []
        state.fail = false
        state.close.mockReset()
        state.toast.mockReset()
        state.formErr.mockReset()
    })
    afterEach(cleanup)

    it("sababsiz o'chirish tugmasi o'chiq, so'rov ketmaydi", () => {
        mount()
        expect(screen.getByText("bank_page.delete_history_hint")).toBeTruthy()
        const btn = screen.getByText("actions.delete").closest("button")!
        expect(btn.disabled).toBe(true)
        fireEvent.change(screen.getByLabelText(/bank_page.delete_reason/), { target: { value: "   " } })
        fireEvent.blur(screen.getByLabelText(/bank_page.delete_reason/))
        expect(btn.disabled).toBe(true)
        expect(screen.getByText("bank_page.delete_reason_required")).toBeTruthy()
        fireEvent.click(btn)
        expect(state.deleteCalls).toEqual([])
    })

    it("sabab bilan: DELETE tanasida reason (bo'sh joylarsiz), muvaffaqiyatda yopiladi", async () => {
        mount()
        fireEvent.change(screen.getByLabelText(/bank_page.delete_reason/), { target: { value: "  ikki marta yuklangan " } })
        fireEvent.click(screen.getByText("actions.delete"))
        await waitFor(() => expect(state.close).toHaveBeenCalled())
        expect(state.deleteCalls).toEqual([["checkout/bank/transactions/7", { data: { reason: "ikki marta yuklangan" } }]])
        expect(state.toast).toHaveBeenCalledWith("messages.success_delete")
    })

    it("server xatosida modal ochiq qoladi, xato ko'rsatiladi", async () => {
        state.fail = true
        mount()
        fireEvent.change(screen.getByLabelText(/bank_page.delete_reason/), { target: { value: "xato" } })
        fireEvent.click(screen.getByText("actions.delete"))
        await waitFor(() => expect(state.formErr).toHaveBeenCalled())
        expect(state.close).not.toHaveBeenCalled()
    })
})
