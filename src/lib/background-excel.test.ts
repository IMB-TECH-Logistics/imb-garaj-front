import { describe, expect, it } from "vitest"
import { backgroundExcelJobs, EXPORT_JOBS } from "./background-excel"

describe("backgroundExcelJobs", () => {
    it.each([
        "transaction/excel",
        "/transaction/excel/",
        "checkout/logs/excel",
        "warehouse/products/excel",
        "warehouse/receipts/lines/excel",
        "warehouse/withdrawals/excel",
        "monitoring/route-norms/excel",
        "vehicles/technical-inspection/spend-excel",
        "manager/runs/excel",
    ])("%s fonda tayyorlanadi", (url) => {
        expect(backgroundExcelJobs(url)).toBe(EXPORT_JOBS)
    })
    it.each(["checkout/payer-reports/preview/excel", "checkout/payer-reports/5/excel", "routes/export", "x/excel"])(
        "%s eskicha sinxron",
        (url) => {
            expect(backgroundExcelJobs(url)).toBeUndefined()
        },
    )
})
