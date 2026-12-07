import { describe, expect, it } from "vitest"
import { SALARY_MISSING_ROW, salaryMissingRow } from "../salary-missing"

// G-97/G-10: «tarif yo'q» 0 oylik qatori barcha oylik jadvallarida bir xil qizil.
describe("salaryMissingRow", () => {
    it("belgi bo'lsa qizil, aks holda bo'sh", () => {
        expect(salaryMissingRow(true)).toBe(SALARY_MISSING_ROW)
        expect(SALARY_MISSING_ROW).toContain("red")
        expect(salaryMissingRow(false)).toBe("")
        expect(salaryMissingRow(undefined)).toBe("")
    })
})
