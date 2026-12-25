import { useGet } from "@/hooks/useGet"
import { useTranslation } from "react-i18next"
import { kontragentUrl, num } from "./api"

export type Part = "should" | "paid" | "leasing" | "fuel" | "other"
type Sums = Record<Part | "left", string | number> & { trips: number }
export type SettlementRow = Sums & { month: string; start: string | number }
export type Settlement = { enabled: boolean; rows: SettlementRow[]; total: Sums | null }
export type SettlementMonth = {
    month: string
    trips: {
        id: number
        number: string
        date: string
        from: string
        to: string
        vehicle: string
        driver: string
        trip: number
        trip_driver: number
        cargo: string
        ttn: string
        amount: string
        cash: boolean
    }[]
    payments: { id: number; date: string; part: Part; amount: string; comment: string; driver: string; station: string }[]
    leasing: {
        contract: number | null
        number: string
        investor: string
        date: string
        vehicles: string[]
        original: string
        rate: string | null
        amount: string
        auto: boolean
        comment: string
    }[]
}

export const PARTS: Part[] = ["should", "paid", "leasing", "fuel", "other"]

export const useSettlement = (id: number) => useGet<Settlement>(kontragentUrl(id, "settlement"))
export const useSettlementMonth = (id: number, month: string) => useGet<SettlementMonth>(kontragentUrl(id, `settlement/${month}`))

export const closedSum = (r: Sums) => num(r.paid) + num(r.leasing) + num(r.fuel) + num(r.other)
export const shownParts = (total: Sums) => PARTS.filter((p) => num(total[p]) !== 0 || (num(total.should) !== 0 && p !== "other"))

export const useParts = (): Record<Part, string> => {
    const { t } = useTranslation()
    return {
        should: t("contragent.settle.should", { defaultValue: "To'lashi kerak" }),
        paid: t("contragent.settle.paid", { defaultValue: "To'lov" }),
        leasing: t("contragent.settle.leasing", { defaultValue: "Lizing" }),
        fuel: t("contragent.settle.fuel", { defaultValue: "Zapravka" }),
        other: t("contragent.settle.other", { defaultValue: "Boshqa" }),
    }
}
