// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest"
import type { MonthlyReport } from "@/pages/home/moliyaviy-hisobot/api"

vi.mock("react-i18next", () => ({ initReactI18next: { type: "3rdParty", init: () => {} }, useTranslation: () => ({ t: (k: string) => k }) }))

import { buildLines } from "../matrix-lines"
import { distOf, groupCols, type Col } from "../matrix-parts"

const col = (id: number, month: string, over: Record<string, unknown> = {}): Col => {
    const r = {
        id, month, month_label: month, status: "draft", rent_total: "107703267", firm_amount: "0", dividends: "0",
        owners: [
            { kontragent: 2, name: "A", dividend: "0", vehicles: [{ part: "head", rent: "80797650" }] },
            { kontragent: 3, name: "B", dividend: "0", vehicles: [{ part: "trailer", rent: "26905617" }] },
        ],
        ...over,
    } as unknown as MonthlyReport
    return { ...r, _dist: distOf(r) }
}
const shown = (cols: Col[]) =>
    buildLines(((k: string) => k) as never, [])
        .filter((l) => l.key.startsWith("rent") && !l.hide?.(cols))
        .map((l) => [l.key, cols.map((c) => l.get(c))])

describe("ijara: tyagach va tirkama alohida", () => {
    it("ikki qator, yig'indisi umumiy ijaraga teng", () => {
        expect(shown([col(1, "2026-10-01")])).toEqual([["rent_head", [-80797650]], ["rent_trailer", [-26905617]]])
    })
    it("chorakda ham ajratiladi", () => {
        const q = groupCols([col(1, "2026-10-01"), col(2, "2026-11-01")], "q")
        expect(shown(q)).toEqual([["rent_head", [-161595300]], ["rent_trailer", [-53811234]]])
    })
    it("kassadagi ijara o'z qatorida", () => {
        expect(shown([col(1, "2026-10-01", { rent_total: "107703367" })]).at(-1)).toEqual(["rent_rest", [-100]])
    })
    it("mashina ijarasi yo'q bo'lsa eski bitta qator", () => {
        expect(shown([col(1, "2026-10-01", { owners: [], rent_total: "500" })])).toEqual([["rent", [-500]]])
    })
})
