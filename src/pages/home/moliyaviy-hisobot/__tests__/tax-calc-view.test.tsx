// @vitest-environment jsdom
import { cleanup, fireEvent, render } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

// CLEAN-44 (H17): TaxCalcView bo'linishidan oldingi xulqni qotiruvchi snapshot testi (soliq/pul raqamlari).
// Komponent faqat ko'rsatadi — POST/PATCH yo'q (tax-card-parts dagi useSave alohida), SUBMIT testi shart emas.
vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => ({ t: (k: string, o?: Record<string, unknown>) => (o ? `${k}:${JSON.stringify(o)}` : k) }),
}))
vi.mock("@/hooks/usePatch", () => ({ usePatch: () => ({ mutate: vi.fn(), isPending: false }) }))
vi.mock("@tanstack/react-query", async (orig) => ({
    ...(await orig<typeof import("@tanstack/react-query")>()),
    useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("../index", () => ({ Money: (p: { value: string | number; strong?: boolean }) => <i data-money={`${p.value}|${String(p.strong)}`} /> }))

import { TaxCalcView } from "../tax-calc-view"
import type { MonthlyReport, OverheadItem, OverheadKey } from "../api"

const calc = {
    bank_income: "1000000.50", cash_income_gross: "400000", cash_fee: "20000", cash_income: "380000",
    bank_vat: "120000", fuel_vat: "30000", rent_vat: "15000.25", vat_pay: "74999.75",
    salary_gross: "500000", pit: "60000", social: "62500", payroll_cost: "622500",
    after_costs: "2500000", bank_service: "3000", salary_fee: "5000", before_tax: "1869500", profit_tax: "224340", net_profit: "1645160",
    dividend_tax: "82258", dividend_fee: "1500", dividend: "1561402",
    fuel_bank: "700000", cash_salary_back: "10000", bank_fees: "8000", fuel_cash: "250000", cash_in: "1951402",
}
const params = { cash_fee_rate: "5", salary_fee_rate: "1", profit_rate: "12", dividend_rate: "5", dividend_fee_rate: "0.5" }
const report = {
    income: "3000000", trip_salary: "100000", trip_other: "50000", other_expense: "70000.5", management_total: "90000", rent: "40000", tax: "30000",
    vehicle_rent: "900000", recoverable: "12000", company_vehicle_expense: "20000", other: "50000", net: "1234567", management_fee_usd: "150", fleet: 12,
    management: "60000", tax_params: params, tax_calc: calc,
    owners: [
        { name: "Ega B", vehicles: [{ vehicle: 2, plate: "10B", part: "trailer", rent_usd: "300", vat_percent: "12", rent: "3600000" }, { vehicle: 1, plate: "01A", part: "head", rent_usd: "500", vat_percent: "0", rent: "6000000" }] },
        { name: "Ega A", vehicles: [{ vehicle: 1, plate: "01A", part: "trailer", rent_usd: "100", vat_percent: "12", rent: "1200000" }] },
    ],
} as unknown as MonthlyReport
const empty = { ...report, recoverable: "0", rent: "0", tax: "0", owners: [], tax_calc: undefined } as unknown as MonthlyReport
const items: Record<string, OverheadItem[]> = {
    other: [{ id: 1, category: "Boshqa 1", comment: "izoh", amount: "100", date: "2026-11-02" } as unknown as OverheadItem],
    management: [{ id: 2, category: "Menejment", comment: "izoh", amount: "200", date: "2026-11-03" } as unknown as OverheadItem],
    rent: [{ id: 3, category: "Ijara", comment: "izoh", amount: "300", date: "2026-11-04" } as unknown as OverheadItem],
    tax: [{ id: 4, category: "Soliq", comment: "izoh", amount: "400", date: "2026-11-05" } as unknown as OverheadItem],
}
const byLine = (k: OverheadKey) => items[k] ?? []
const clean = (s: string) => s.replace(/id="[^"]*"|aria-[a-z]+="[^"]*"|for="[^"]*"|data-(state|radix-[a-z-]+)="[^"]*"/g, "")
const view = (r: MonthlyReport, open: string | null, toggle = vi.fn(() => vi.fn())) =>
    render(<TaxCalcView report={r} open={open} toggle={toggle} byLine={byLine} />)

afterEach(() => cleanup())

describe("TaxCalcView render", () => {
    it("yopiq, to'liq hisob", () => { expect(clean(view(report, null).container.innerHTML)).toMatchSnapshot() })
    it("rent_trailer ochiq (mashinalar tartiblangan)", () => { expect(clean(view(report, "rent_trailer").container.innerHTML)).toMatchSnapshot() })
    it("other ochiq", () => { expect(clean(view(report, "other").container.innerHTML)).toMatchSnapshot() })
    it("management ochiq", () => { expect(clean(view(report, "management").container.innerHTML)).toMatchSnapshot() })
    it("bo'sh hisob (tax_calc yo'q, ijara/soliq 0)", () => { expect(clean(view(empty, null).container.innerHTML)).toMatchSnapshot() })
})

describe("TaxCalcView xulq", () => {
    it("qatorlarni bosish toggle chaqiradi (rent, other, management)", () => {
        const inner = vi.fn()
        const toggle = vi.fn((k: string) => () => inner(k))
        const { container } = view(report, null, toggle as never)
        container.querySelectorAll<HTMLElement>("[class*='cursor-pointer']").forEach((el) => fireEvent.click(el))
        expect([toggle.mock.calls, inner.mock.calls]).toMatchSnapshot()
    })
    it("ijara qatorlari bo'sh bo'lsa rent toggle yo'q", () => {
        const toggle = vi.fn(() => vi.fn())
        view({ ...report, owners: [] } as unknown as MonthlyReport, null, toggle as never)
        expect(toggle.mock.calls.map((c) => (c as unknown[])[0])).toMatchSnapshot()
    })
})
