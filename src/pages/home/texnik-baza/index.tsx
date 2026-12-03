import { isForbidden } from "@/lib/forbidden"
import EmptyBox from "@/components/custom/empty-box"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table"
import { TECH_BASE } from "@/constants/api-endpoints"
import { useHasAction } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { useNavigate } from "@tanstack/react-router"
import { Plus } from "lucide-react"
import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import AddTrailer from "./add-trailer"
import { TechPager } from "./tech-pager"
import { TechRowView } from "./tech-row-view"
import { TechTableHead } from "./tech-table-head"
import { TechToolbar } from "./tech-toolbar"
import type { TechKind, TechRow } from "./types"
import type { ListResponse } from '@/types/others'

const TexnikBaza = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const canControl = useHasAction("tech_base_control")
    const [kind, setKind] = useState<TechKind>("truck")
    const [searchInput, setSearchInput] = useState("")
    const [search, setSearch] = useState("")
    const [page, setPage] = useState(1)
    const [addOpen, setAddOpen] = useState(false)

    useEffect(() => {
        const id = setTimeout(() => {
            setSearch(searchInput.trim())
            setPage(1)
        }, 350)
        return () => clearTimeout(id)
    }, [searchInput])

    const { data, isLoading, error } = useGet<ListResponse<TechRow>>(TECH_BASE, {
        params: { kind, search, page },
    })
    const rows = data?.results ?? []
    const totalPages = data?.total_pages ?? 1

    if (isForbidden(error)) return null

    const open = (row: TechRow) =>
        navigate({ to: "/texnik-baza/$id", params: { id: String(row.id) } })

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-semibold">{t("tb.title")}</h1>
                {canControl && (
                    <Button
                        icon={<Plus size={16} />}
                        onClick={() => setAddOpen(true)}
                    >
                        {t("tb.add_trailer")}
                    </Button>
                )}
            </div>

            <TechToolbar
                kind={kind}
                onKindChange={(k) => {
                    setKind(k)
                    setPage(1)
                }}
                searchInput={searchInput}
                onSearchInput={setSearchInput}
            />

            <div className="overflow-x-auto rounded-lg border">
                <Table>
                    <TechTableHead kind={kind} />
                    <TableBody>
                        {isLoading ?
                            Array.from({ length: 6 }).map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell colSpan={6}>
                                        <Skeleton className="h-9 w-full" />
                                    </TableCell>
                                </TableRow>
                            ))
                        :   rows.map((row) => (
                                <TechRowView key={row.id} row={row} kind={kind} onOpen={open} />
                            ))
                        }
                    </TableBody>
                </Table>
                {!isLoading && <EmptyBox data={rows} height="h-48" />}
            </div>

            {totalPages > 1 && (
                <TechPager page={page} totalPages={totalPages} onPage={setPage} />
            )}

            <AddTrailer open={addOpen} onOpenChange={setAddOpen} />
        </div>
    )
}

export default TexnikBaza
