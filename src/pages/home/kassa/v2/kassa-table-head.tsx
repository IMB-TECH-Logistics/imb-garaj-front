import { ReactNode } from "react"
import { Download, X } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Combobox } from "@/components/ui/combobox"
import { Switch } from "@/components/ui/switch"
import { formatMoney } from "@/lib/format-money"
import { KassaRequest, LOOSE_PAGE_SIZE, n } from "./api"
import { CategoryFilter } from "./category-filter"
import { CloseDetailModal } from "./close-detail-modal"
import { ExcelModal } from "./excel-modal"
import { KassaRow, kindFilters } from "./kassa-rows"
import { Filter, Head } from "./table-cells"

type Props = {
    switcher: ReactNode
    actions: ReactNode
    group?: string | null | undefined
    groupLabel?: string | undefined
    onClearGroup?: (() => void) | undefined
    pendingCount: number
    hasMore: boolean
    remaining: number
    onMore: () => void
    byVehicle: boolean
    vehicleList: { id: number; truck_number: string }[]
    vehicle: number | null
    setVehicle: (v: number | null) => void
    categoryNames: string[] | undefined
    category: string | null
    setCategory: (v: string | null) => void
    totals: { net: string | number } | undefined
    kindF: string
    setKindF: (v: string) => void
    dir: string
    setDir: (v: string) => void
    vst: boolean
    real: unknown
    navigate: (o: never) => void
    onExcel: () => void
    detail: KassaRow | null
    onReject: (r: KassaRequest) => void
}

export const KassaTableHead = ({ switcher, actions, group, groupLabel, onClearGroup, pendingCount, hasMore, remaining, onMore, byVehicle, vehicleList, vehicle, setVehicle, categoryNames, category, setCategory, totals, kindF, setKindF, dir, setDir, vst, real, navigate, onExcel, detail, onReject }: Props) => {
    const { t } = useTranslation()
    return (
            <Head
                left={<>{switcher}{group && (
                    <Badge variant="secondary" className="gap-1.5 cursor-pointer" onClick={onClearGroup}>
                        {groupLabel}
                        <X size={12} />
                    </Badge>
                )}{!!pendingCount && <Badge variant="orange">{t("fin.kv2.pending_n", { count: pendingCount })}</Badge>}{hasMore && (
                    <Button size="sm" variant="outline" onClick={onMore}>
                        {t("fin.kv2.requests_more", { defaultValue: "Yana {{count}} ta so'rov", count: Math.min(LOOSE_PAGE_SIZE, remaining) })} ({remaining})
                    </Button>
                )}</>}
                right={<>
                    {byVehicle && (
                        <Combobox
                            label={t("table.vehicle")}
                            options={vehicleList.map((v) => ({ id: v.id, name: v.truck_number }))}
                            value={vehicle}
                            setValue={(v) => setVehicle(v ? Number(v) : null)}
                            labelKey="name"
                            valueKey="id"
                            className="h-10 w-44"
                        />
                    )}
                    {(group || category) && totals && (
                        <span className="text-sm whitespace-nowrap">
                            {t("fin.kv2.col_total")}: <b className="tabular-nums">{formatMoney(n(totals.net))} {t("page.som")}</b>
                        </span>
                    )}
                    <CategoryFilter names={categoryNames} value={category} onChange={setCategory} />
                    {!group && <>
                        <Filter value={kindF} onChange={setKindF} options={kindFilters(t)} />
                        <Filter value={dir} onChange={setDir} options={[["all", t("fin.kv2.filter_in_out")], ["in", t("fin.kv2.filter_only_in")], ["out", t("fin.kv2.filter_only_out")]]} />
                    </>}
                    {vst && (
                        <label className="flex items-center gap-2 text-sm whitespace-nowrap cursor-pointer" title={t("fin.kv2.real_hint")}>
                            <Switch
                                checked={!!real}
                                onCheckedChange={(on) => navigate({ search: (prev: Record<string, unknown>) => ({ ...prev, real: on ? 1 : undefined }) } as never)}
                            />
                            {t("fin.kv2.real_toggle")}
                        </label>
                    )}
                    <Button onClick={() => onExcel()}>
                        <Download size={16} />
                        Excel
                    </Button>
                    <ExcelModal />
                    <CloseDetailModal row={detail} onReject={onReject} />
                    {actions}
                </>}
            />
    )
}
