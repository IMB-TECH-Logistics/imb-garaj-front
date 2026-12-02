import ParamInput from "@/components/as-params/input"
import Modal from "@/components/custom/modal"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { SETTINGS_COUNTRIES } from "@/constants/api-endpoints"
import { useHasAction } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { useGlobalStore } from "@/store/global-store"
import { useSearch } from "@tanstack/react-router"
import { CirclePlus } from "lucide-react"
import { useTranslation } from "react-i18next"
import CountriesTable from "./tables/country"
import AddCountriesModal from "./tables/country/add-country"
import type { ListResponse } from '@/types/others'
import type { RolesType } from '@/types/settings/roles'

const Locations = () => {
    const { t } = useTranslation()
    const hasControl = useHasAction("settings_locations_control")
    const { openModal } = useModal("country-modal")
    const { clearKey } = useGlobalStore()
    const search = useSearch({ strict: false })
    const { data } = useGet<ListResponse<RolesType>>(SETTINGS_COUNTRIES, {
        params: {
            search: search.country_search,
            page: search.page,
            page_size: search.page_size,
        },
    })

    const handleCountyModalOpen = () => {
        clearKey(SETTINGS_COUNTRIES)
        openModal()
    }

    return (
        <>
            <Card>
                <CardHeader className="pb-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-2">
                            <CardTitle className="text-xl font-semibold tracking-tight">
                                {t("form.country")}
                            </CardTitle>
                            {data?.count !== undefined && (
                                <Badge className="text-sm">{data.count}</Badge>
                            )}
                        </div>
                        <div className="flex items-center  gap-4">
                            <div className="w-full sm:w-[360px]">
                                <ParamInput
                                    fullWidth
                                    placeholder={`${t("actions.search")}...`}
                                    searchKey="country_search"
                                    pageKey="page"
                                />
                            </div>
                            {hasControl && (
                                <Button
                                    className="flex items-center gap-2"
                                    onClick={handleCountyModalOpen}
                                >
                                    <CirclePlus size={18} />
                                    {t("actions.add")}
                                </Button>
                            )}
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="flex-1 min-h-0 pt-0">
                    <div className="h-full rounded-md overflow-hidden">
                        <div className="h-full ">
                            <CountriesTable />
                        </div>
                    </div>
                </CardContent>
            </Card>
            <Modal
                size="max-w-xl"
                title={t("settings.locations.add_country")}
                modalKey="country-modal"
            >
                <AddCountriesModal />
            </Modal>
        </>
    )
}

export default Locations
