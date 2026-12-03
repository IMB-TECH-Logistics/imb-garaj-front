import ParamPagination from "@/components/as-params/pagination"
import DeleteModal from "@/components/custom/delete-modal"
import EmptyBox from "@/components/custom/empty-box"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { SETTINGS_COUNTRIES } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { useGlobalStore } from "@/store/global-store"
import { useSearch } from "@tanstack/react-router"
import { Key } from "react"
import { useColumnsCountriesTable } from "./country-cols"
import { CountryRowTable } from "./country-row"
import type { ListResponse } from '@/types/others'
import type { RolesType } from '@/types/settings/roles'

const CountriesTable = () => {
    const search = useSearch({ strict: false })
    const { data } = useGet<ListResponse<RolesType>>(SETTINGS_COUNTRIES, {
        params: {
            search: search.country_search,
            page: search.page,
            page_size: search.page_size,
        },
    })
    const { getData } = useGlobalStore()
    const selectedCountry = getData(SETTINGS_COUNTRIES) as RolesType | null
    const columns = useColumnsCountriesTable()
    const totalColumns = columns.length + 2

    return (
        <div className="">
            <div className="rounded-md border overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            {columns.map(
                                (
                                    column: { header?: unknown },
                                    index: Key | null | undefined,
                                ) => (
                                    <TableHead
                                        key={index}
                                        className="whitespace-nowrap"
                                    >
                                        {column.header as import("react").ReactNode}
                                    </TableHead>
                                ),
                            )}
                            <TableHead className="whitespace-nowrap text-right sticky right-10 bg-card"></TableHead>
                            <TableHead className="w-[40px] sticky right-0 bg-card"></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {data?.results.map((country, index) => (
                            <CountryRowTable
                                key={country.id}
                                countries={country}
                                index={index}
                                colSpan={totalColumns}
                            />
                        ))}
                        {data?.results.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={totalColumns}>
                                    <EmptyBox height="h-40" />
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>

            <div className="flex my-3 justify-center">
                <ParamPagination totalPages={data?.total_pages} />
            </div>

            <DeleteModal
                modalKey="delete-country"
                path={SETTINGS_COUNTRIES}
                id={selectedCountry?.id}
                name={selectedCountry?.name}
            />
        </div>
    )
}

export default CountriesTable
