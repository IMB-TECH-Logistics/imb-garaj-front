import { describe, expect, it } from "vitest"
import { ALERT_DAYS } from "../types"

// G-84: hujjat muddati ogohlantirishi texnik ko'rik bilan bir xil — 7 kun (backend vehicle_document.ALERT_DAYS).
describe("documents ALERT_DAYS", () => {
    it("7 kun", () => {
        expect(ALERT_DAYS).toBe(7)
    })
})
