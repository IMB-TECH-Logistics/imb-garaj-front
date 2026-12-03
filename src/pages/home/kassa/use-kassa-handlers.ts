import type { MutableRefObject } from "react"
import type { KassaSummaryData, KassaSummaryGroup } from "./summary"
import type { DriverRow } from "./kassa-sidebar"
import type { UrlSearch } from "@/lib/router-search"

type Args = {
    search: UrlSearch
    navigate: (opts: { search: never }) => unknown
    driverFilterId: number | null
    driversRef: MutableRefObject<HTMLDivElement | null>
    setDriversHighlight: (v: boolean) => void
}

export const useKassaHandlers = ({ search, navigate, driverFilterId, driversRef, setDriversHighlight }: Args) => {
    const handleDriverClick = (driver: DriverRow) => {
        if (!driver.id) return
        const next = driverFilterId === driver.id ? undefined : driver.id
        navigate({
            search: { ...search, driver: next, page: undefined } as never,
        })
    }

    const handleViewChange = (val: string) => {
        navigate({
            search: {
                ...search,
                kassa_view: val === "transactions" ? undefined : val,
                page: undefined,
                ordering: undefined,
            } as never,
        })
    }

    const clearDriverFilter = () => {
        navigate({ search: { ...search, driver: undefined } as never })
    }

    const handleTypeChange = (val: string) => {
        navigate({
            search: {
                ...search,
                type: val === "all" ? undefined : val,
                page: undefined,
            } as never,
        })
    }

    const handleKindChange = (val: string) => {
        navigate({
            search: {
                ...search,
                tx_kind: val === "all" ? undefined : val,
                page: undefined,
            } as never,
        })
    }

    const handleSummaryGroup = (group: KassaSummaryGroup, data: KassaSummaryData) => {
        navigate({
            search: {
                ...search,
                kassa_view: undefined,
                group,
                from_date: data.from_date,
                to_date: data.to_date,
                tx_kind: undefined,
                type: undefined,
                page: undefined,
            } as never,
        })
    }

    const handleSummaryKind = (kind: "cash" | "card") => {
        navigate({
            search: {
                ...search,
                kassa_view: undefined,
                group: undefined,
                tx_kind: kind,
                page: undefined,
            } as never,
        })
    }

    const handleSummaryDrivers = () => {
        driversRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
        setDriversHighlight(true)
    }

    const clearGroupFilter = () => {
        navigate({ search: { ...search, group: undefined, page: undefined } as never })
    }

    const goToRequests = () => {
        navigate({ search: { ...search, kassa_view: "requests" } as never })
    }

    return {
        handleDriverClick, handleViewChange, clearDriverFilter, handleTypeChange, handleKindChange,
        handleSummaryGroup, handleSummaryKind, handleSummaryDrivers, clearGroupFilter, goToRequests,
    }
}
