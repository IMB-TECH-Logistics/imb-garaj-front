export const REPORT_DUES = "kontragent/report-dues"
export const DUE_PAYMENTS = `${REPORT_DUES}/payments`
export const DUE_TRANSACTIONS = `${REPORT_DUES}/transactions`
export const DUE_GIVEN = `${REPORT_DUES}/given`
export const DUE_PAY_MODAL = "report-due-pay"
export const DUE_DELETE_MODAL = "report-due-payment-delete"

export const DUE_FILE_ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp,.xls,.xlsx,.doc,.docx"
export const DUE_FILE_MAX = 10 * 1024 * 1024

export type DueStatus = "paid" | "deducted" | "partial" | "unpaid"
export type DueDirection = "pay" | "receive"

export type DuePayment = {
    id: number
    amount: string
    date: string
    comment: string
    link: string
    file_name: string
    transaction: number | null
    transaction_label: string
    created_by_name: string
}

export type DueAuto = { date: string; amount: string; source: "kassa" | "bank" | "expense" | "withheld"; label: string }

export type DuePart = { amount: string; deducted: string; paid: string; left: string }

export type Due = {
    report: number
    month: string
    key: string
    direction: DueDirection
    kontragent: number | null
    kontragent_name: string
    amount: string
    auto: DueAuto[]
    parts: { cash: DuePart; bank: DuePart } | null
    paid: string
    deducted: string
    left: string
    status: DueStatus
    payments: DuePayment[]
}

export type DueGiven = { kontragent: number; amount: string }

export type DueTransaction = {
    id: number
    source: "kassa" | "bank"
    created: string
    amount: string
    left: string
    label: string
}

export const dueId = (d: Due) => `${d.report}-${d.key}-${d.kontragent ?? ""}`
