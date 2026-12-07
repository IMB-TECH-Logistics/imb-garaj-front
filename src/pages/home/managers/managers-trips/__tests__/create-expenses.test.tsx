// @vitest-environment jsdom
// G-93/G-41: reys xarajati qatori summa, xarajat turi va to'lov turisiz saqlanmaydi.
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

const state = vi.hoisted(() => ({ create: vi.fn(), edit: vi.fn() }))

vi.mock("react-i18next", async (orig) => ({ ...(await orig<object>()), useTranslation: () => ({ t: (k: string) => k }) }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("@tanstack/react-query", async (orig) => ({ ...(await orig<object>()), useQueryClient: () => ({ invalidateQueries: vi.fn() }) }))
vi.mock("@/store/global-store", () => ({ useGlobalStore: () => ({ getData: () => ({ id: 5 }) }) }))
vi.mock("@/hooks/useGet", () => ({ useGet: () => ({ data: { results: [{ id: 1, name: "Naqd" }] }, isLoading: false }) }))
vi.mock("@/hooks/usePost", () => ({ usePost: () => ({ mutate: state.create, isPending: false }) }))
vi.mock("@/hooks/usePatch", () => ({ usePatch: () => ({ mutate: state.edit, isPending: false }) }))
vi.mock("@/hooks/useDelete", () => ({ useDelete: () => ({ mutate: vi.fn(), isPending: false }) }))

import { z } from "zod"
import ExpensesModal, { expensesSchema } from "../create-expenses"

const t = ((k: string) => k) as unknown as Parameters<typeof expensesSchema>[0]
const row = (r: Record<string, unknown>) => expensesSchema(t).safeParse({ expenses: [r] })
const paths = (r: z.SafeParseReturnType<unknown, unknown>) => (r.success ? [] : r.error.issues.map((i) => i.path.join(".")))

afterEach(() => { cleanup(); state.create.mockReset(); state.edit.mockReset() })

describe("expensesSchema (G-93)", () => {
    it("bo'sh qator: summa, xarajat turi, to'lov turi xato", () => {
        expect(paths(row({ amount: 0, category: 0, payment_type: 0, comment: "" })).sort()).toEqual([
            "expenses.0.amount", "expenses.0.category", "expenses.0.payment_type",
        ])
    })
    it("faqat kategoriya bo'sh — faqat kategoriya xato (G-41)", () => {
        expect(paths(row({ amount: 1000, category: null, payment_type: 1 }))).toEqual(["expenses.0.category"])
    })
    it("to'liq qator o'tadi", () => {
        expect(row({ amount: 1000, category: 2, payment_type: 1, comment: "" }).success).toBe(true)
    })
})

describe("ExpensesModal saqlash", () => {
    it("bo'sh yangi qator yuborilmaydi", async () => {
        render(<ExpensesModal expenses={[]} />)
        fireEvent.click(screen.getByText("actions.add"))
        fireEvent.click(screen.getByText("actions.save"))
        await waitFor(() => expect(screen.getAllByText("ui.common.select_item").length).toBeGreaterThan(0))
        expect(state.create).not.toHaveBeenCalled()
    })

    it("to'liq saqlangan qatorni tahrirlash yuboriladi", async () => {
        render(<ExpensesModal expenses={[{ id: 3, amount: 1000, category: 2, payment_type: 1, comment: "" }]} />)
        fireEvent.click(screen.getByLabelText("actions.edit"))
        fireEvent.click(screen.getByText("actions.save"))
        await waitFor(() => expect(state.edit).toHaveBeenCalledTimes(1))
        expect(state.edit.mock.calls[0]![1]).toMatchObject({ amount: 1000, category: 2, payment_type: 1 })
    })
})
