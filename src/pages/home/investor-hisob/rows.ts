import { num, LedgerRow } from "@/pages/home/kontragent/api"
import { MonthlyReport } from "@/pages/home/moliyaviy-hisobot/api"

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

const isExpense = (r: LedgerRow) => r.source.type === "kassa_expense" || r.kind === "goods" || r.kind === "service"

export const buildMonths = (reports: MonthlyReport[], ledger: LedgerRow[], investor: number): InvestorMonth[] => {
    const outgoing = ledger.filter((r) => r.dir === "out" && r.status === "done" && r.source.type !== "report")
    const byMonth = (month: string, expense: boolean) =>
        outgoing
            .filter((r) => r.date.slice(0, 7) === month && isExpense(r) === expense)
            .reduce((s, r) => s + num(r.amount), 0)
    const months = new Map<string, MonthlyReport | undefined>()
    reports.forEach((r) => months.set(r.month.slice(0, 7), r))
    outgoing.forEach((r) => {
        const m = r.date.slice(0, 7)
        if (!months.has(m)) months.set(m, undefined)
    })
    let left = 0
    return [...months.keys()].sort().map((month) => {
        const report = months.get(month)
        const owner = report?.owners.find((o) => o.kontragent === investor)
        const rent = num(owner?.rent)
        const dividend = num(owner?.dividend)
        const expense = byMonth(month, true)
        const paid = byMonth(month, false)
        const income = rent + dividend
        const profit = income - expense
        left += profit - paid
        return { month, draft: report?.status === "draft", rent, dividend, income, expense, profit, paid, left }
    })
}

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
