// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

// G-28: kassir yopish so'rovida tarifdan farqli oylikni qizil ko'radi: «tarif X → Y, sabab: ...»
vi.mock("react-i18next", async (orig) => ({
    ...(await orig<typeof import("react-i18next")>()),
    useTranslation: () => ({ t: (k: string, o?: Record<string, unknown>) => (o ? `${k}:${JSON.stringify(o)}` : k) }),
}))

import { CloseLines, SalaryChanges } from "../table-cells"
import type { CloseBreakdown } from "../api"

const base: CloseBreakdown = {
    trip_start: "2026-11-01", trip_end: "2026-11-10", given: 1000000, earned: 0, spent: 0, due: 1000000, avans_left: 1000000, salary: 250000, net: 750000,
}
const changes = [{ order: 11, route: "A → B", tariff: "300000.00", amount: "250000.00", reason: "kechikdi" }]

afterEach(cleanup)

describe("SalaryChanges (G-28)", () => {
    it("farq bo'lmasa hech narsa chiqmaydi", () => {
        expect(render(<SalaryChanges items={undefined} />).container.innerHTML).toBe("")
        expect(render(<SalaryChanges items={[]} />).container.innerHTML).toBe("")
        expect(render(<CloseLines c={base} />).container.textContent).not.toContain("salary_changed_badge")
    })
    it("tarif -> yangi summa va sabab qizil ko'rinadi", () => {
        const { container } = render(<SalaryChanges items={changes} />)
        const box = container.querySelector("[data-salary-changes]")!
        expect(box.className).toContain("text-destructive")
        expect(box.textContent).toContain("fin.kv2.salary_changed_title")
        const line = JSON.parse(box.querySelector("li")!.textContent!.replace("fin.kv2.salary_change_line:", ""))
        expect(line.route).toBe("A → B")
        expect(line.reason).toBe("kechikdi")
        expect(line.tariff).not.toBe(line.amount)
    })
    it("jadval qatorida belgi", () => {
        const { container } = render(<CloseLines c={{ ...base, salary_changes: changes }} />)
        expect(container.textContent).toContain("fin.kv2.salary_changed_badge")
    })
})
