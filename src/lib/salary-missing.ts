/** G-97/G-10: tarif topilmagani uchun 0 bilan yozilgan oylik qatori — barcha oylik jadvallarida bir xil qizil fon. */
export const SALARY_MISSING_ROW = "bg-red-500/10 hover:bg-red-500/15"

/** Qator «tarif yo'q» bo'lsa qizil fon, aks holda bo'sh (DataTable `rowColor` uchun). */
export const salaryMissingRow = (missing: boolean | null | undefined) => (missing ? SALARY_MISSING_ROW : "")
