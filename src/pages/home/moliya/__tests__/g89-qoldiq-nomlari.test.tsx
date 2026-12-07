// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import uz from "@/i18n/locales/uz/common.json"
import uzCyrl from "@/i18n/locales/uz-Cyrl/common.json"
import ru from "@/i18n/locales/ru/common.json"
import en from "@/i18n/locales/en/common.json"
import ja from "@/i18n/locales/ja/common.json"

// G-89: moliya daftari sahifasidagi ikki "qoldiq" aniq nomlangan. Hisob-kitob o'zgarmaydi — faqat yorliqlar.
const state = vi.hoisted(() => ({ search: {} as Record<string, unknown> }))

vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => ({ t: (k: string) => k }),
}))
vi.mock("@tanstack/react-router", () => ({ useSearch: () => state.search }))
vi.mock("@/hooks/useGet", () => ({
    useGet: () => ({ data: { balance: 100, income_total: 0, expense_total: 0, advance_total: 0, profit: 0 }, isError: false }),
}))
vi.mock("../candlestick-chart", () => ({ default: () => null }))
vi.mock("../income-expense-chart", () => ({ default: () => null }))
vi.mock("../flow-chart", () => ({ default: () => null }))
vi.mock("../transaction-ledger", () => ({ default: () => null }))
vi.mock("../cashflow-forecast", () => ({ default: () => null }))
vi.mock("../debtor-creditor", () => ({ DebtorCard: () => null, CreditorCard: () => null }))
vi.mock("@/components/as-params/date-picker-range", () => ({ default: () => null, isReversedRange: () => false }))

import MoliyaPage from "../index"

afterEach(() => {
    cleanup()
    state.search = {}
})

describe("G-89: qoldiq nomlari", () => {
    it("yuqori karta kassa qoldig'i deb nomlanadi", () => {
        render(<MoliyaPage />)
        expect(screen.getByText("fin.moliya.cash_balance")).toBeTruthy()
        expect(screen.queryByText("form.balance")).toBeNull()
    })

    it("davr oxiriga ham kassa qoldig'i nomi bilan", () => {
        state.search = { from_date: "2026-11-01", to_date: "2026-11-30" }
        render(<MoliyaPage />)
        expect(screen.getByText("fin.moliya.cash_balance_period_end")).toBeTruthy()
    })

    it.each([["uz", uz], ["uz-Cyrl", uzCyrl], ["ru", ru], ["en", en], ["ja", ja]])("%s: ikkala nom bor va har xil", (_lang, dict) => {
        const d = dict as { fin: { moliya: Record<string, string> }; form: Record<string, string> }
        const card = d.fin.moliya.cash_balance ?? ""
        const ledger = d.form.period_running_total
        expect(card).toBeTruthy()
        expect(d.fin.moliya.cash_balance_period_end).toBeTruthy()
        expect(ledger).toBeTruthy()
        expect(card).not.toBe(ledger)
        expect(d.form.period_opening_balance).toBeTruthy()
        expect(d.form.period_running_total_hint).toContain(card.split(" (")[0]!.split("（")[0]!)
    })

    it("uz: aniq matnlar", () => {
        expect(uz.fin.moliya.cash_balance).toBe("Kassa qoldig'i (hamma kassa yozuvlari)")
        expect(uz.form.period_running_total).toBe("Daftar natijasi (reys va xarajatlar)")
    })
})
