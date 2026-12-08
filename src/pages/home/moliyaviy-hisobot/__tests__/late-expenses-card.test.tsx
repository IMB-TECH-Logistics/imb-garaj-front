// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

// G-98: o'tgan oylar uchun kech kiritilgan xarajat — alohida bo'lim (oy, mashina, summa) va jami.
vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => ({ t: (k: string) => k }),
}))
vi.mock("../index", () => ({ Money: (p: { value: string | number; strong?: boolean }) => <i data-money={`${p.value}|${String(p.strong)}`} /> }))

import { LateExpensesCard } from "../late-expenses-card"
import type { MonthlyReport } from "../api"

afterEach(cleanup)

const report = (extra: Partial<MonthlyReport>) => ({ id: 1, month: "2026-12", ...extra }) as unknown as MonthlyReport

describe("LateExpensesCard", () => {
    it("qator bo'lmasa hech narsa ko'rsatmaydi", () => {
        expect(render(<LateExpensesCard report={report({})} />).container.innerHTML).toBe("")
        expect(render(<LateExpensesCard report={report({ late_expenses: [] })} />).container.innerHTML).toBe("")
    })

    it("oy, mashina, summa va jamini chiqim sifatida ko'rsatadi", () => {
        const { container, getByText } = render(
            <LateExpensesCard
                report={report({
                    late_expense: "230.00",
                    late_expenses: [
                        { month: "2026-10", month_label: "Oktabr 2026", vehicle_id: 7, vehicle: "01A777AA", amount: "150.00" },
                        { month: "2026-11", month_label: "Noyabr 2026", vehicle_id: 8, vehicle: null, amount: "80" },
                    ],
                })}
            />,
        )
        expect(getByText("fin_report.late.title")).toBeTruthy()
        expect(getByText("Oktabr 2026")).toBeTruthy()
        expect(getByText("01A777AA")).toBeTruthy()
        expect(getByText("—")).toBeTruthy()
        const money = [...container.querySelectorAll("[data-money]")].map((e) => e.getAttribute("data-money"))
        expect(money).toEqual(["-150|undefined", "-80|undefined", "-230|true"])
    })
})
