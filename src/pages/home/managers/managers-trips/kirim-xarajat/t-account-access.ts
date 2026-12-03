import { useHasAction } from "@/constants/useUser"
import { ADVANCE_ACTION } from "../row-extras"
import { FinanceRow } from "./types"

export type Section = "tushum" | "avans" | "xarajat" | "zapravka" | "oylik"

export const SECTION_ORDER: Section[] = ["avans", "tushum", "xarajat", "oylik", "zapravka"]

export function useSectionAccess() {
    const access = {
        avans: { view: useHasAction(["trip_kassa_advance_view", "trip_kassa_advance_control"]), control: useHasAction("trip_kassa_advance_control") },
        tushum: { view: useHasAction(["trip_kassa_income_view", "trip_kassa_income_control"]), control: useHasAction("trip_kassa_income_control") },
        xarajat: { view: useHasAction(["trip_kassa_expense_view", "trip_kassa_expense_control"]), control: useHasAction("trip_kassa_expense_control") },
        oylik: { view: useHasAction(["trip_kassa_salary_view", "trip_kassa_salary_control"]), control: useHasAction("trip_kassa_salary_control") },
        zapravka: { view: useHasAction(["trip_kassa_fuel_transfer_view", "trip_kassa_fuel_transfer_control"]), control: useHasAction("trip_kassa_fuel_transfer_control") },
    } satisfies Record<Section, { view: boolean; control: boolean }>
    return {
        ...access,
        balance: useHasAction("trip_kassa_balance_view"),
        fuelTank: useHasAction("trip_kassa_fuel_tank_view"),
    }
}

export const sectionOfRow = (row: FinanceRow): Section => {
    if (row.action === ADVANCE_ACTION || row.return_id) return "avans"
    if (row.action === 1) return "tushum"
    if (row.category_code === "salary") return "oylik"
    if (row.category_code === "fuel" && /o.?tkaz/i.test(row.payment_type_name ?? "")) return "zapravka"
    return "xarajat"
}

export type SectionAccess = ReturnType<typeof useSectionAccess>
