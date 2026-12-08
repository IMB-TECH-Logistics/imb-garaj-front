import { useHasAction } from "@/constants/useUser"
import { ADVANCE_ACTION } from "../row-extras"
import { FinanceRow } from "./types"

export type Section = "tushum" | "avans" | "xarajat" | "naqdsiz" | "zapravka" | "oylik"

export const SECTION_ORDER: Section[] = ["avans", "tushum", "xarajat", "naqdsiz", "oylik", "zapravka"]

export function useSectionAccess() {
    // G-104: oylik bo'limi faqat «Haydovchi oyligini ko'rish» ruxsati borga (lavozimga qaramay)
    const seeSalary = useHasAction("driver_salary_amounts_view")
    const salaryView = useHasAction(["trip_kassa_salary_view", "trip_kassa_salary_control"])
    const salaryControl = useHasAction("trip_kassa_salary_control")
    const access = {
        avans: { view: useHasAction(["trip_kassa_advance_view", "trip_kassa_advance_control"]), control: useHasAction("trip_kassa_advance_control") },
        tushum: { view: useHasAction(["trip_kassa_income_view", "trip_kassa_income_control"]), control: useHasAction("trip_kassa_income_control") },
        xarajat: { view: useHasAction(["trip_kassa_expense_view", "trip_kassa_expense_control"]), control: useHasAction("trip_kassa_expense_control") },
        // G-58: naqdsiz xarajat - xarajat bo'limi ruxsatlari bilan bir xil (sectionOfRow baribir "xarajat" qaytaradi)
        naqdsiz: { view: useHasAction(["trip_kassa_expense_view", "trip_kassa_expense_control"]), control: useHasAction("trip_kassa_expense_control") },
        oylik: { view: seeSalary && salaryView, control: seeSalary && salaryControl },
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
