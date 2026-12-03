import { describe, expect, it } from "vitest"
import { formatGrouped, formatNumberRu, formatUsdCents, formatUsdInt, MONEY_UI_DECIMALS, roundMoneyUi, roundQty, roundTo } from "../number-format"

describe("H2 CLEAN-42/151", () => {
    it("formatNumberRu eski toLocaleString('ru-RU') bilan teng", () => {
        for (const v of [0, 5, 1234, 1234567.891, 1234.5678, -1234.5]) {
            expect(formatNumberRu(v)).toBe(v.toLocaleString("ru-RU", { maximumFractionDigits: 3 }))
            expect(formatNumberRu(v, 1)).toBe(v.toLocaleString("ru-RU", { maximumFractionDigits: 1 }))
            expect(formatNumberRu(v, 0)).toBe(v.toLocaleString("ru-RU", { maximumFractionDigits: 0 }))
        }
    })
    it("roundMoneyUi/roundQty/roundTo bir xil natija (3 xona)", () => {
        expect(MONEY_UI_DECIMALS).toBe(3)
        for (const v of [0, 1.2345, -1.2345, 0.0005, -0.0005, 99.9995]) {
            expect(roundMoneyUi(v)).toBe(roundTo(v, 3))
            expect(roundQty(v)).toBe(roundTo(v, 3))
        }
    })
    it("order-list: formatGrouped(butun) probel ajratgich", () => {
        expect(formatGrouped(1234567)).toBe("1 234 567")
        expect(formatGrouped(1500.4)).toBe("1 500")
    })
    it("USD ikki ko'rinish ataylab", () => {
        expect(formatUsdCents(1234.5)).toBe("$ 1 234,50")
        expect(formatUsdInt(1234.5)).toMatch(/^\$1 23[45]$/)
    })
})
