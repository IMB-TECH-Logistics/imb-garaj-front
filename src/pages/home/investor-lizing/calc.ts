import { amountText, num, usd } from "@/pages/home/kontragent/api"

export type LeaseVehicle = { kind: "truck" | "trailer" | "other"; plate: string; model: string }
export type Currency = "UZS" | "USD"
export type PlanRow = { due_date: string; principal: string; interest: string }
export type LeasePayment = { id: number; date: string; amount: number; rate: number | null; amount_uzs: number | null; comment: string; entry: number | null; paid_by?: string | undefined }
export type ScheduleRow = {
    n: number
    label: "down" | "month"
    due_date: string
    amount: number
    principal?: number | undefined
    interest?: number | undefined
    paid: number
    agreed: number | null
    due: number
    status: "paid" | "partial" | "overdue" | "due" | "upcoming" | "closed"
}
export type LeaseSummary = {
    total: number
    paper_total: number
    paid: number
    paid_uzs: number
    remaining: number
    months_left: number
    overdue: number
    overdue_count: number
    this_month: number
    next: { due_date: string; amount: number; paper: number } | null
    progress: number
}
export type LeaseContract = {
    id: number
    kontragent: number
    kontragent_name: string
    company: string
    number: string
    signed_date: string
    total: number
    down_payment: number
    monthly: number
    start_month: string
    months: number
    pay_day: number
    currency: Currency
    plan: PlanRow[]
    agreed: { month: string; amount: string }[]
    agreed_monthly: number | null
    agreed_from: string | null
    comment: string
    file_name: string
    has_file: boolean
    closed: boolean
    payer: number | null
    payer_name: string
    vehicles: LeaseVehicle[]
    summary: LeaseSummary
    schedule?: ScheduleRow[]
    payments?: LeasePayment[]
}
type MoneyTotals = { this_month: number; overdue: number; overdue_contracts: number; remaining: number; active: number }
export type LeaseTotals = MoneyTotals & { usd: MoneyTotals | null }

export const cash = (v: number, currency: Currency) => (currency === "USD" ? usd(v) : amountText(v))

const n = (v: unknown) => num((v ?? 0) as string)

const toContract = (c: LeaseContract): LeaseContract => ({
    ...c,
    total: n(c.total),
    down_payment: n(c.down_payment),
    monthly: n(c.monthly),
    currency: c.currency ?? "UZS",
    plan: c.plan ?? [],
    agreed: c.agreed ?? [],
    agreed_monthly: c.agreed_monthly == null ? null : n(c.agreed_monthly),
    agreed_from: c.agreed_from ?? null,
    summary: {
        ...c.summary,
        total: n(c.summary.total),
        paper_total: n(c.summary.paper_total),
        paid: n(c.summary.paid),
        paid_uzs: n(c.summary.paid_uzs),
        remaining: n(c.summary.remaining),
        overdue: n(c.summary.overdue),
        this_month: n(c.summary.this_month),
        next: c.summary.next ? { due_date: c.summary.next.due_date, amount: n(c.summary.next.amount), paper: n(c.summary.next.paper) } : null,
    },
    schedule: (c.schedule ?? []).map((r) => ({
        ...r,
        amount: n(r.amount),
        paid: n(r.paid),
        agreed: r.agreed == null ? null : n(r.agreed),
        due: n(r.due),
        principal: r.principal == null ? undefined : n(r.principal),
        interest: r.interest == null ? undefined : n(r.interest),
    })),
    payments: (c.payments ?? []).map((p) => ({
        ...p,
        amount: n(p.amount),
        rate: p.rate == null ? null : n(p.rate),
        amount_uzs: p.amount_uzs == null ? null : n(p.amount_uzs),
    })),
})

export const normContract = (c: unknown) => toContract(c as LeaseContract)

const moneyTotals = (t: Partial<MoneyTotals> | null | undefined): MoneyTotals => ({
    this_month: n(t?.this_month),
    overdue: n(t?.overdue),
    overdue_contracts: t?.overdue_contracts ?? 0,
    remaining: n(t?.remaining),
    active: t?.active ?? 0,
})

export const normTotals = (raw: unknown): LeaseTotals => {
    const t = raw as Partial<LeaseTotals> | undefined
    return { ...moneyTotals(t), usd: t?.usd ? moneyTotals(t.usd) : null }
}

export const contractTotal = (c: { total: number; down_payment: number; monthly: number; months: number }) =>
    c.total > 0 ? c.total : c.down_payment + c.monthly * c.months
