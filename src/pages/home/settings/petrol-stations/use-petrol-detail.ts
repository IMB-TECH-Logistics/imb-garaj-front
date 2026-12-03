import { SETTINGS_PETROL_STATIONS } from "@/constants/api-endpoints"
import { useHasAction } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { useQueryClient } from "@tanstack/react-query"
import { useNavigate, useParams, useSearch } from "@tanstack/react-router"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { type StationCashFlowRow, useStationCashFlowColumns } from "./cashflow-cols"
import { type PetrolStationRow } from "./cols"
import { useEditCashFlowStore } from "./edit-cashflow-modal"
import { type StationStats } from "./detail-stats"
import type { ListResponse } from "@/types/others"
import type { UrlSearch } from "@/lib/router-search"

export const CASH_FLOW_DELETE_KEY = "petrol-cash-flow-delete"

export const TABS: { key: string; labelKey: string; action: number | null }[] = [
    { key: "all", labelKey: "status.all", action: null },
    { key: "topups", labelKey: "settings.expenses.flow_income", action: 1 },
    { key: "expenses", labelKey: "settings.petrol.expense", action: -1 },
]

export const usePetrolDetail = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const queryClient = useQueryClient()
    const { id } = useParams({ strict: false }) as { id: string }
    const stationId = Number(id)
    const search = useSearch({ strict: false }) as UrlSearch
    const activeTab = (search.tab as string) ?? "all"
    const activeAction =
        TABS.find((t) => t.key === activeTab)?.action ?? null

    const hasControl = useHasAction("settings_petrol_stations_control")

    const { data: station, error: stationError } = useGet<PetrolStationRow>(
        `${SETTINGS_PETROL_STATIONS}/${stationId}`,
        { enabled: !!stationId, options: { retry: false } },
    )

    const { data: stats } = useGet<StationStats>(
        `${SETTINGS_PETROL_STATIONS}/${stationId}/stats`,
        {
            params: {
                from_date: search.from_date,
                to_date: search.to_date,
            },
            enabled: !!station,
        },
    )

    const { data: cashflows, isLoading } = useGet<
        ListResponse<StationCashFlowRow>
    >(`${SETTINGS_PETROL_STATIONS}/${stationId}/cash-flows`, {
        params: {
            search: search.cashflow_search,
            page: search.page,
            page_size: search.page_size,
            action: activeAction,
            from_date: search.from_date,
            to_date: search.to_date,
        },
        enabled: !!station,
    })

    const { openModal: openTopUp } = useModal("petrol-top-up")
    const { openModal: openExpense } = useModal("petrol-expense")
    const editCashFlow = useEditCashFlowStore()
    const { openModal: openDeleteCashFlow } = useModal(CASH_FLOW_DELETE_KEY)
    const [deletingCashFlow, setDeletingCashFlow] =
        useState<StationCashFlowRow | null>(null)

    const refetchAll = () => {
        queryClient.refetchQueries({
            predicate: (q) => String(q.queryKey[0]).includes("petrol-stations"),
        })
    }

    const columns = useStationCashFlowColumns()

    const handleEditCashFlow = (row: StationCashFlowRow) => {
        editCashFlow.open(row)
    }

    const handleDeleteCashFlow = (row: StationCashFlowRow) => {
        setDeletingCashFlow(row)
        openDeleteCashFlow()
    }

    const setTab = (key: string) => {
        navigate({
            search: (prev: UrlSearch) => ({ ...prev, tab: key, page: 1 }),
        } as never)
    }

    const notFound = !stationId || stationError?.response?.status === 404
    const goBack = () => navigate({ to: "/petrol-stations" })

    return {
        t, stationId, activeTab, hasControl, station, stats, cashflows, isLoading,
        openTopUp, openExpense, editCashFlow, deletingCashFlow, refetchAll, columns,
        handleEditCashFlow, handleDeleteCashFlow, setTab, notFound, goBack,
    }
}
