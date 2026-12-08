import { FinanceRow, uzsOf } from "./types"

// UZS kartalar: summa serverdan so'mda keladi (uzsOf)
export const sumOf = (rows: FinanceRow[]) => rows.reduce((a, r) => a + uzsOf(r), 0)
export const isTransferFuel = (r: FinanceRow) => r.category_code === "fuel" && /o.?tkaz/i.test(r.payment_type_name ?? "")

// G-58: "Naqd xarajat" faqat Naqd usuli (kassir yopish oynasi bilan teng: backend hisobot/haydovchi.py, payment_type__method=CASH).
// Usul kelmasa (eski javob) - avvalgidek naqd hisoblanadi.
const CASH_METHOD = 1
const isNonSalaryExpense = (r: FinanceRow) => r.category_code !== "salary" && !isTransferFuel(r)
export const isCashExpense = (r: FinanceRow) =>
    isNonSalaryExpense(r) && (r.payment_type_method == null || r.payment_type_method === CASH_METHOD)
// Kassa, Plastik va boshqa naqdsiz usullar. Pul o'tkazishli yoqilg'i bu yerga kirmaydi (o'z kartasida) - ikki marta sanalmaydi.
export const isCashlessExpense = (r: FinanceRow) =>
    isNonSalaryExpense(r) && r.payment_type_method != null && r.payment_type_method !== CASH_METHOD
