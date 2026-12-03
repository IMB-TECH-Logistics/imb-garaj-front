import ParamInput from "@/components/as-params/input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Combobox } from "@/components/ui/combobox"
import { Switch } from "@/components/ui/switch"
import { MapPin, Wallet } from "lucide-react"
import { useTranslation } from "react-i18next"
import type { ViloyatTariffsResponse } from "./cols"

type Props = {
    data: ViloyatTariffsResponse | undefined
    onlyUnpriced: boolean
    setOnlyUnpriced: (val: boolean) => void
    unpricedTotal: number
    openCitiesModal: () => void
    viloyat: string | undefined
    setViloyat: (val: string | number | null) => void
    showBulk: boolean
    openBulkModal: () => void
}

const SalaryHeaderActions = ({
    data,
    onlyUnpriced,
    setOnlyUnpriced,
    unpricedTotal,
    openCitiesModal,
    viloyat,
    setViloyat,
    showBulk,
    openBulkModal,
}: Props) => {
    const { t } = useTranslation()
    return (
                            <>
                                <label className="flex items-center gap-2 text-sm whitespace-nowrap">
                                    <Switch aria-label={t("page.vt_only_unpriced")} checked={onlyUnpriced} onCheckedChange={setOnlyUnpriced} />
                                    {t("page.vt_only_unpriced")}
                                    {unpricedTotal > 0 && (
                                        <Badge variant="destructive" className="text-xs">
                                            {unpricedTotal}
                                        </Badge>
                                    )}
                                </label>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={openCitiesModal}
                                    icon={<MapPin size={16} />}
                                >
                                    {t("page.vt_cities_btn")}
                                    {(data?.cities?.length ?? 0) > 0 && (
                                        <Badge variant="secondary" className="ml-1 text-xs">
                                            {data?.cities?.length}
                                        </Badge>
                                    )}
                                </Button>
                                <div className="w-52">
                                    <Combobox
                                        className="h-10 text-sm"
                                        label={t("page.vt_viloyat")}
                                        options={data?.viloyats}
                                        value={viloyat ?? null}
                                        setValue={setViloyat}
                                        labelKey="name"
                                        valueKey="id"
                                    />
                                </div>
                                <div className="w-full sm:w-72">
                                    <ParamInput
                                        fullWidth
                                        searchKey="salary_search"
                                        pageKey="page"
                                    />
                                </div>
                                {showBulk ? (
                                    <Button
                                        type="button"
                                        onClick={openBulkModal}
                                        icon={<Wallet size={16} />}
                                    >
                                        {t("actions.give_salary_btn")}
                                    </Button>
                                ) : null}
                            </>
    )
}

export default SalaryHeaderActions
