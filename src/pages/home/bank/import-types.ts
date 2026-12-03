import { type IncomeType } from "./income-modal"

export const PREVIEW_URL = "checkout/bank/import/preview/"
export const CONFIRM_URL = "checkout/bank/import/confirm/"

export type Action = "station_top_up" | "kontragent_out" | "bank_fee" | "to_kassa" | "expense" | "income" | "approve_request" | "skip"

export type PreviewLine = {
    key: string
    operated_at: string
    doc_no: string
    counterparty_name: string
    counterparty_inn: string
    debit: string | number
    credit: string | number
    purpose: string
    action: Action
    label: string
    petrol_station?: number | null | undefined
    new_station_name?: string | null | undefined
    fuel_type?: string | undefined
    income_type?: IncomeType | undefined
    kontragent?: number | null | undefined
    new_kontragent_name?: string | null | undefined
    new_kontragent_type?: string | undefined
    request?: string | null | undefined
    duplicate: boolean
}

export type Preview = { own_inn: string; lines: PreviewLine[]; totals: { debit: number; credit: number } }

export type Choice = {
    action: Action
    label: string
    petrol_station: number | null
    new_station_name: string | null
    fuel_type?: string | undefined
    income_type?: IncomeType | undefined
    kontragent?: number | null | undefined
    new_kontragent_name?: string | null | undefined
    new_kontragent_type?: string | undefined
    request?: string | null | undefined
}

export type StationOption = { id: number; name: string; fuel_type?: string | undefined }

export const NEW_STATION = "new"

export const errorText = (e: unknown) => {
    const x = e as { response?: { data?: { detail?: string | undefined; message?: string | undefined } | undefined } | undefined; message?: string | undefined } | undefined
    return x?.response?.data?.detail || x?.response?.data?.message || x?.message || "Error"
}
