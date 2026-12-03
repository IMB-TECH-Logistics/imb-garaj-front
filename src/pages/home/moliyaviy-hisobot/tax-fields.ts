import { TaxParams } from "./api"
import { parseWholeAmount } from "@/lib/amount-input"

export type Field = Exclude<keyof TaxParams, "enabled">

export const RATES: Field[] = [
    "vat_rate",
    "pit_rate",
    "social_rate",
    "profit_rate",
    "dividend_rate",
    "cash_fee_rate",
    "salary_fee_rate",
    "dividend_fee_rate",
    "bank_markup",
]
export const AMOUNTS: Field[] = ["bank_income", "salary_official", "bank_service"]

// Stavka: "12", "12.5", "12." — "1.2.3" va "." jimgina 0 bo'lmasin (GARAJ-03-BIZ-84)
// va 100% va undan yuqori stavka serverda ham rad etiladi (GARAJ-02-BIZ-162)
export const validRate = (v: string) => /^\d+(\.\d*)?$/.test(v) && Number(v) < 100
// Bo'sh maydon jimgina 0 bo'lmasin: summa uchun raqam kerak (bank_income bo'sh = avtomatik) (GARAJ-03-BIZ-85)
// Kasr ("1500.5") jimgina 15005 bo'lmasin: butun so'm bo'lmasa rad (GARAJ F12 / YANGI-2)
export const amountResult = (k: Field, v: string) =>
    k === "bank_income" && v.trim() === "" ? ({ ok: true, digits: "", value: 0 } as const) : parseWholeAmount(v)
export const validAmount = (k: Field, v: string) => amountResult(k, v).ok
export const amountError = (k: Field, v: string) => {
    const r = amountResult(k, v)
    if (r.ok) return null
    return r.reason === "fraction" ? "fin_report.tf.amount_fraction"
        : r.reason === "empty" ? "fin_report.tf.amount_empty"
        : "fin_report.tf.amount_invalid"
}
export const amountValue = (k: Field, v: string) => {
    const r = amountResult(k, v)
    return r.ok ? r.value : 0
}
