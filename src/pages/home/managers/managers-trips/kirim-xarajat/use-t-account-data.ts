import { MANAGERS_CASHFLOW, MANAGERS_CASHFLOW_DRIVER_STAT, MANAGERS_CASHFLOW_TRIP_STAT } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import type { ListResponse } from "@/types/others"
import { FinanceRow } from "./types"

type CashflowStat = { income_uzs?: number | string | null | undefined; expense_uzs?: number | string | null | undefined; return_fuel_amount_uzs?: number | string | null | undefined; return_fuel?: number | string | null | undefined }

export function useTAccountData({ mode, tripId, hideToggle }: { mode: "aylanma" | "haydovchi"; tripId?: number | undefined; hideToggle?: boolean | undefined }) {
    // Trip statistic (aylanma mode)
    const { data: tripStat } = useGet<CashflowStat>(
        `${MANAGERS_CASHFLOW_TRIP_STAT}/${tripId}/statistic`,
        { enabled: mode === "aylanma" && !!tripId },
    )

    // Driver statistic (haydovchi mode)
    const { data: driverStat } = useGet<CashflowStat>(
        `${MANAGERS_CASHFLOW_DRIVER_STAT}/${tripId}/statistic`,
        { enabled: mode === "haydovchi" && !!tripId },
    )

    // Cashflow list for the two-column view
    const isDriver = mode === "haydovchi"
    const { data: incomeData } = useGet<ListResponse<FinanceRow>>(
        MANAGERS_CASHFLOW,
        {
            params: { trip: tripId, action: isDriver ? "1,2" : 1, page_size: 100000, ...(isDriver ? { driver: true } : {}) },
            enabled: !!tripId,
            options: { queryKey: [MANAGERS_CASHFLOW, "t-hisob-income", tripId, isDriver] },
        },
    )
    const { data: expenseData } = useGet<ListResponse<FinanceRow>>(
        MANAGERS_CASHFLOW,
        {
            params: { trip: tripId, action: -1, page_size: 100000, ...(isDriver ? { driver: true } : {}) },
            enabled: !!tripId,
            options: { queryKey: [MANAGERS_CASHFLOW, "t-hisob-expense", tripId, isDriver] },
        },
    )

    const { data: allExpenseData } = useGet<ListResponse<FinanceRow>>(
        MANAGERS_CASHFLOW,
        {
            params: { trip: tripId, action: -1, page_size: 100000 },
            enabled: !!tripId && !!hideToggle,
            options: { queryKey: [MANAGERS_CASHFLOW, "t-hisob-all-expense", tripId] },
        },
    )
    return { tripStat, driverStat, isDriver, incomeData, expenseData, allExpenseData }
}
