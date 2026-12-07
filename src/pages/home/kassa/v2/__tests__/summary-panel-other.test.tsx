// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("react-i18next", async (orig) => ({ ...(await orig<typeof import("react-i18next")>()), useTranslation: () => ({ t: (k: string) => k }) }))
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn() }))
vi.mock("@/hooks/use-vst-finance", () => ({ useVstFinance: () => true }))
vi.mock("@/pages/home/kontragent/api", () => ({ num: (v: unknown) => Number(v ?? 0), useKontragentSummary: () => ({ data: undefined }) }))
vi.mock("../period-filter", () => ({ KassaPeriodFilter: () => null }))
vi.mock("../api", () => ({ n: (v: unknown) => Number(v ?? 0), usePeriod: () => ({ from_date: undefined, to_date: undefined }) }))

import { SummaryPanel } from "../summary-panel"

afterEach(cleanup)

const baseKassa = {
    opening: null,
    closing: 0,
    income: { total: 0, drivers: 0, trips_direct: 0, external: 0, noncash: 0, reversals: 0, other: 0 },
    outcome: { total: 0, avans: 0, farq: 0, other_expense: 0, reversals: 0, other: 0 },
}

const renderPanel = (kassa: typeof baseKassa, other_expense?: Record<string, number>) =>
    render(
        <SummaryPanel
            sm={{ income: { total: 0 }, expense: { cash: 0 }, kassa, other_expense } as never}
            ov={undefined}
            drivers={[]}
            from_date={undefined}
            view="all"
            driver={null}
            lineProps={() => ({ onClick: () => undefined, active: false })}
            expProps={() => ({ onClick: () => undefined, active: false })}
            expenseLines={[]}
            setDriver={() => undefined}
            setView={() => undefined}
        />,
    )

describe("G-45: VST panelida 'Boshqa' qatorlari", () => {
    it("nol bo'lsa chiqmaydi", () => {
        renderPanel(baseKassa)
        expect(screen.queryByText("fin.kv2.other_income")).toBeNull()
        expect(screen.queryByText("fin.kv2.other_expenses")).toBeNull()
    })
    it("nol bo'lmasa chiqadi (qatorlar yig'indisi sarlavha jamiga teng bo'lishi uchun)", () => {
        renderPanel({ ...baseKassa, income: { ...baseKassa.income, other: 1500 }, outcome: { ...baseKassa.outcome, other: 700 } })
        expect(screen.getByText("fin.kv2.other_income")).toBeTruthy()
        expect(screen.getByText("fin.kv2.other_expenses")).toBeTruthy()
    })
})

describe("G-67: turi belgilanmagan eski chiqim", () => {
    it("reysdan tashqari xarajatlar ichida alohida qator, 'Boshqa xarajatlar' ga ikkinchi marta chiqmaydi", () => {
        // kategoriyali 150 000 + eski 400 000: backend other = 0 (unclassified alohida kalitda)
        renderPanel(
            { ...baseKassa, outcome: { ...baseKassa.outcome, total: 550000, other_expense: 150000, other: 0 } },
            { total: 550000, garaj: 0, ombor: 0, ofis: 0, chiqim: 150000, unclassified: 400000 },
        )
        expect(screen.getByText("fin.kv2.unclassified_expense")).toBeTruthy()
        expect(screen.queryByText("fin.kv2.other_expenses")).toBeNull()
    })
    it("nol yoki eski backend (kalit yo'q) bo'lsa chiqmaydi", () => {
        renderPanel(baseKassa, { total: 150000, garaj: 0, chiqim: 150000 })
        expect(screen.queryByText("fin.kv2.unclassified_expense")).toBeNull()
    })
})
