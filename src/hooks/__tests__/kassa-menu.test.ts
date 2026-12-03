import { describe, expect, it, vi } from "vitest"

// usePaths tarmoq/i18n/router import qiladi — faqat toza menyu mantiqi sinaladi, shuning uchun mock.
vi.mock("@/constants/useUser", () => ({ moduleOfCode: (c: string) => c, useUser: () => ({}), useWarehouseOwner: () => true }))
vi.mock("@/hooks/use-document-alerts", () => ({ useDocumentAlerts: () => ({ count: 0 }) }))
vi.mock("@/hooks/use-tech-check-alerts", () => ({ useTechCheckAlerts: () => ({ count: 0 }) }))
vi.mock("@/hooks/use-no-price-alerts", () => ({ useNoPriceAlerts: () => ({ count: 0 }) }))
vi.mock("@tanstack/react-router", () => ({ useLocation: () => ({ pathname: "/" }) }))
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (k: string) => k }) }))

import { buildMenuItems, filterMenuItems } from "../usePaths"

const t = (k: string) => k
const base = { kassaV2: false, investorsV1: false, kontragentOn: false, bankOn: false, finReportOn: false }
const labels = (flags: object, perms: string[]) =>
    filterMenuItems(buildMenuItems(t as never, { ...base, ...flags }), perms).map((i) => i.path)

describe("G-76: Kassa menyusi kassa rejimiga qarab", () => {
    it("eski (standart) rejim: kassir (faqat kassa_cashier_view) Kassa ko'rmaydi", () => {
        expect(labels({}, ["kassa_cashier_view"])).not.toContain("/kassa")
        expect(labels({}, ["kassa_payer_view"])).not.toContain("/kassa")
    })
    it("eski rejim: manager_cashflow_view bor bo'lsa Kassa ko'rinadi", () => {
        expect(labels({}, ["manager_cashflow_view"])).toContain("/kassa")
    })
    it("yangi (v2) rejim: kassir Kassa ko'radi", () => {
        expect(labels({ kassaV2: true, kassaDriverCash: true }, ["kassa_cashier_view"])).toContain("/kassa")
    })
    it("VST (driver_cash v1): kassir Kassa ko'radi (o'zgarmagan)", () => {
        expect(labels({ kassaDriverCash: true }, ["kassa_cashier_view"])).toContain("/kassa")
    })
})
