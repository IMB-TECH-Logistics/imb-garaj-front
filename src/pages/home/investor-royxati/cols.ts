import { num } from "@/pages/home/kontragent/api"
import { useTranslation } from "react-i18next"
import { LedgerRow } from "./api"

export type ColKey = "opening" | "due" | "leasing" | "given" | "taken" | "balance"

export const COLS: { key: ColKey }[] = [{ key: "opening" }, { key: "due" }, { key: "leasing" }, { key: "given" }, { key: "taken" }, { key: "balance" }]

export const rowValue = (r: LedgerRow | undefined, key: ColKey) => (!r ? 0 : key === "due" ? num(r.due) + num(r.late ?? 0) : num(r[key] ?? 0))

export const balanceTone = (v: string | number) => (num(v) > 0 ? "text-destructive" : num(v) < 0 ? "text-green-600" : "text-muted-foreground")

export const useColLabel = () => {
    const { t } = useTranslation()
    const text: Record<ColKey, string> = {
        opening: t("investor_ledger.col_opening", { defaultValue: "Oy boshida" }),
        due: t("investor_ledger.col_due", { defaultValue: "Daromadi" }),
        leasing: t("investor_ledger.col_leasing", { defaultValue: "Lizing" }),
        given: t("investor_ledger.col_given", { defaultValue: "Investorga berildi" }),
        taken: t("investor_ledger.col_taken", { defaultValue: "Investordan olindi" }),
        balance: t("investor_ledger.col_balance", { defaultValue: "Balans (bizning qarz)" }),
    }
    return (k: ColKey) => text[k]
}
