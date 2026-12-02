export const INVESTOR_SUMMARY = "kontragent/investor-summary"

type Money = string | number

export type SummaryMonth = {
    month: string
    status: "draft" | "approved" | null
    rent: Money
    dividend: Money
    income: Money
    expense: Money
    profit: Money
    paid: Money
    left: Money
}

export type InvestorSummary = {
    investors: { id: number; name: string }[]
    investor?: { id: number; name: string }
    investment?: { vehicle_count: number; vehicle_usd: Money; vehicle_uzs: Money; cash: Money }
    months?: SummaryMonth[]
    company?: {
        month: string
        income: Money
        rent: Money
        net: Money
        costs: { fuel: Money; salary: Money; vehicle: Money; other: Money; total: Money }
        pct: Money
        dividend: Money
        firm_share: Money
        firm_amount: Money
    }[]
    vehicles?: { month: string; vehicle: number; plate: string; orders: number; km: Money; working_days: number; idle_days: number; income: Money; expense: Money; rent: Money; net: Money }[]
}
