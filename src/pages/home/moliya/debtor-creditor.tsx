import { sumMoney } from "@/lib/money-math"
import { useMemo } from "react"
import { useSearch } from "@tanstack/react-router"
import { useGet } from "@/hooks/useGet"
import { FINANCE_DEBTORS, FINANCE_CREDITORS } from "@/constants/api-endpoints"
import { cn } from "@/lib/utils"
import { useTranslation } from "react-i18next"
import { formatIntUz } from "@/lib/number-format"
import { type UrlSearch } from "@/lib/router-search"

type Entry = { name: string; amount: number; days: number; note?: string | undefined }

type PartnerItem = { id: number; name: string; amount: string | number; days: number; note: string }
type PartnerResponse = { results: PartnerItem[]; total: string | number }

function usePartners(url: string) {
    const search = useSearch({ strict: false }) as UrlSearch
    const { data, isLoading, isError } = useGet<PartnerResponse>(url, {
        params: { from_date: search?.from_date, to_date: search?.to_date },
    })
    const entries = useMemo<Entry[]>(
        () =>
            (data?.results ?? []).map((r) => ({
                name: r.name,
                amount: Number(r.amount),
                days: r.days,
                note: r.note,
            })),
        [data],
    )
    return { entries, isLoading, isError }
}

const fmt = formatIntUz

function StatusDot({ days }: { days: number }) {
    const { t } = useTranslation()
    return (
        <span
            className={cn(
                "size-2 rounded-full shrink-0",
                days > 30 ? "bg-red-500" : days > 14 ? "bg-amber-500" : "bg-emerald-500",
            )}
            title={t("fin.common.days_n", { count: days })}
        />
    )
}

function EntryList({
    entries,
    variant,
    isLoading,
    isError,
}: {
    entries: Entry[]
    variant: "income" | "expense"
    isLoading: boolean
    isError: boolean
}) {
    const { t } = useTranslation()
    const total = sumMoney(entries.map((e) => e.amount))
    const isIncome = variant === "income"
    return (
        <div className="h-full flex flex-col">
            <div className="pl-4 pr-12 pt-3 pb-[17px] shrink-0 border-b flex flex-wrap items-center gap-x-3">
                <h3 className="text-xs font-semibold">{isIncome ? t("fin.debtor.owed_to_us") : t("fin.debtor.we_owe")}</h3>
                <span className={cn("text-xs font-semibold", isIncome ? "text-emerald-500" : "text-red-500")}>
                    {isIncome ? "+" : "-"}{fmt(total)}
                </span>
            </div>
            <div className="flex-1 overflow-y-auto">
                {(isLoading || isError || entries.length === 0) && (
                    <div
                        className={cn(
                            "px-4 py-6 text-center text-xs",
                            isError ? "text-destructive" : "text-muted-foreground",
                        )}
                    >
                        {isLoading
                            ? t("fin.debtor.loading")
                            : isError
                              ? t("fin.debtor.load_error")
                              : t("fin.debtor.empty")}
                    </div>
                )}
                {entries.map((e, i) => (
                    <div key={i} className="px-4 py-2 border-b border-border/40 hover:bg-muted/30 transition-colors flex items-start gap-2">
                        <StatusDot days={e.days} />
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-medium truncate">{e.name}</span>
                                <span className={cn("text-xs font-semibold shrink-0", isIncome ? "text-emerald-500" : "text-red-500")}>
                                    {isIncome ? "+" : "-"}{fmt(e.amount)}
                                </span>
                            </div>
                            <div className="flex items-center justify-between mt-0.5">
                                <span className="text-[10px] text-muted-foreground">{e.note}</span>
                                <span className={cn(
                                    "text-[10px] font-medium",
                                    e.days > 30 ? "text-red-500" : e.days > 14 ? "text-amber-500" : "text-muted-foreground",
                                )}>{t("fin.common.days_n", { count: e.days })}</span>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}

export function DebtorCard() {
    const { entries, isLoading, isError } = usePartners(FINANCE_DEBTORS)
    return <EntryList entries={entries} variant="income" isLoading={isLoading} isError={isError} />
}

export function CreditorCard() {
    const { entries, isLoading, isError } = usePartners(FINANCE_CREDITORS)
    return <EntryList entries={entries} variant="expense" isLoading={isLoading} isError={isError} />
}

export default function DebtorCreditor() {
    return (
        <div className="grid grid-cols-2 gap-3 h-full">
            <DebtorCard />
            <CreditorCard />
        </div>
    )
}
