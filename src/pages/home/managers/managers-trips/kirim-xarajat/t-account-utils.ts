import { FinanceRow, uzsOf } from "./types"

// UZS kartalar: summa serverdan so'mda keladi (uzsOf)
export const sumOf = (rows: FinanceRow[]) => rows.reduce((a, r) => a + uzsOf(r), 0)
export const isCashExpense = (r: FinanceRow) =>
    r.category_code !== "salary" && !(r.category_code === "fuel" && /o.?tkaz/i.test(r.payment_type_name ?? ""))
