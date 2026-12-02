import { useGet } from "@/hooks/useGet"
import { Investment, KONTRAGENT, kontragentUrl, LedgerRow, num, useKontragents, usd } from "@/pages/home/kontragent/api"
import { OwnedVehicle, VEHICLE_OWNERS } from "@/pages/home/kontragent/owned-vehicles-card"
import { MONTHLY_REPORTS, MonthlyReport } from "@/pages/home/moliyaviy-hisobot/api"
import { useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { buildMonths } from "./rows"
import { InvestorView } from "./view"

const InvestorHisob = () => {
    const { t } = useTranslation()
    const { data: investors = [] } = useKontragents("investor")
    const { data: reports, isError } = useGet<MonthlyReport[]>(MONTHLY_REPORTS)
    const { data: owned = [] } = useGet<OwnedVehicle[]>(VEHICLE_OWNERS)
    const [picked, setPicked] = useState<number | null>(null)
    const id = picked ?? investors[0]?.id ?? 0
    const { data: ledger } = useGet<LedgerRow[]>(id ? kontragentUrl(id, "ledger") : KONTRAGENT, { enabled: !!id })
    const { data: investments = [] } = useGet<Investment[]>(id ? kontragentUrl(id, "investments") : KONTRAGENT, { enabled: !!id })

    const rows = useMemo(() => buildMonths(reports ?? [], ledger ?? [], id), [reports, ledger, id])
    const invested = (kind: Investment["kind"]) =>
        investments.filter((i) => i.kind === kind).reduce((s, i) => s + num(i.amount_usd), 0)
    const value = (v: number) => (v ? usd(v) : t("investor_hisob.not_set"))
    const name = investors.find((i) => i.id === id)?.name ?? ""

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-semibold">{name || t("investors.title")}</h1>
                <select
                    aria-label={t("investors.fields.name")}
                    className="h-10 w-64 rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    value={id}
                    onChange={(e) => setPicked(Number(e.target.value))}
                >
                    {investors.map((i) => (
                        <option key={i.id} value={i.id}>{i.name}</option>
                    ))}
                </select>
            </div>
            {isError ?
                <p className="text-sm text-muted-foreground">{t("investor_hisob.no_access")}</p>
            :   reports && ledger && (
                    <InvestorView
                        name={name}
                        rows={rows}
                        info={{
                            vehicles: owned.filter((o) => o.kontragent === id).map((o) => o.plate),
                            vehicleValue: value(invested("vehicle")),
                            cash: value(invested("cash")),
                        }}
                    />
                )
            }
        </div>
    )
}

export default InvestorHisob
