import { num } from "@/pages/home/kontragent/api"
import { SummaryMonth } from "./api"

export type InvestorMonth = {
    month: string
    draft: boolean
    rent: number
    dividend: number
    income: number
    expense: number
    profit: number
    paid: number
    left: number
}

type Totals = Omit<InvestorMonth, "month" | "draft">

export const toMonths = (months: SummaryMonth[]): InvestorMonth[] =>
    months.map((m) => ({
        month: m.month,
        draft: m.status === "draft",
        rent: num(m.rent),
        dividend: num(m.dividend),
        income: num(m.income),
        expense: num(m.expense),
        profit: num(m.profit),
        paid: num(m.paid),
        left: num(m.left),
    }))

export const totals = (rows: InvestorMonth[]): Totals => {
    const sum = (k: keyof Totals) => rows.reduce((s, r) => s + r[k], 0)
    return {
        rent: sum("rent"),
        dividend: sum("dividend"),
        income: sum("income"),
        expense: sum("expense"),
        profit: sum("profit"),
        paid: sum("paid"),
        left: rows.length ? rows[rows.length - 1].left : 0,
    }
}
