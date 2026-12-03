import ParamTabs from "@/components/as-params/tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { DataTable } from "@/components/ui/datatable"
import { DRIVERS_OVERVIEW } from "@/constants/api-endpoints"
import { useHasAction } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { formatExperience } from "@/lib/format-experience"
import DriverFormPage from "./driver-form-page"
import { useNavigate, useParams, useSearch } from "@tanstack/react-router"
import { ArrowLeft, Edit } from "lucide-react"
import { useMemo } from "react"
import { useTranslation } from "react-i18next"
import { DriverOverview, DriverTripRow, num } from "./detail-types"
import { useAylanmaCols } from "./detail-cols"
import { DriverHeaderCard } from "./detail-header"
import { DriverInfoTab } from "./detail-info"
import { looseSearch, type UrlSearch } from "@/lib/router-search"

/** Column defs expose `accessorKey` only on some variants. */
type ColKey = { accessorKey?: string | undefined }

export default function HaydovchiDetail() {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { id } = useParams({ strict: false }) as { id: string }
    const search = useSearch({ strict: false }) as UrlSearch
    const driverId = Number(id)
    const canEdit = useHasAction("hr_drivers_control")

    const { data: overview, isError: overviewError, isLoading: overviewLoading } = useGet<DriverOverview>(
        `${DRIVERS_OVERVIEW}/${driverId}/overview`,
        { enabled: !!driverId, options: { retry: false } },
    )

    const { data: trips, isLoading: tripsLoading } = useGet<DriverTripRow[]>(
        `${DRIVERS_OVERVIEW}/${driverId}/trips`,
        { enabled: !!driverId },
    )

    const allAylanmaCols = useAylanmaCols()
    // GARAJ-07-SEC-17: oylik ruxsati yo'q rolga driver_earnings/salary_unpaid_uzs kelmaydi — 0 emas, ustun yashirin
    // reys yo'q bo'lsa ham oylik ustunlari ko'rsatilmaydi (bo'sh jadvalda "—" qolmasin)
    const showTripSalary = !!trips?.length && trips.some((r) => r.driver_earnings !== undefined)
    const aylanmaCols = useMemo(
        () => (showTripSalary ? allAylanmaCols : allAylanmaCols.filter((c) => (c as ColKey).accessorKey !== "driver_earnings" && c.id !== "salary_status")),
        [allAylanmaCols, showTripSalary],
    )

    const setEditing = (on: boolean) =>
        navigate({
            search: looseSearch((prev: Record<string, unknown>) => ({ ...prev, edit: on ? "1" : undefined })),
        })

    if (search?.edit === "1" && canEdit) {
        return (
            <DriverFormPage
                driverId={driverId}
                onBack={() => setEditing(false)}
                onSaved={() => setEditing(false)}
            />
        )
    }

    if (overviewLoading) {
        return <div className="py-20 flex justify-center text-muted-foreground">{t("messages.loading")}</div>
    }

    if (overviewError || !overview) {
        return (
            <div className="flex flex-col items-center justify-center gap-4 py-20 text-muted-foreground">
                <p className="text-lg font-medium">{t("page.not_found")}</p>
                <Button onClick={() => navigate({ to: "/haydovchilar" })}>
                    <ArrowLeft size={16} className="mr-2" />
                    {t("page.back_to_list")}
                </Button>
            </div>
        )
    }

    const handleAylanmaClick = (row: DriverTripRow) => {
        navigate({
            to: "/haydovchilar/$id/aylanma/$tripId",
            params: { id, tripId: String(row.id) },
            search: {
                name: search?.name,
                start: row.start ?? undefined,
                end: row.end ?? undefined,
            } as never,
        })
    }

    const handleEdit = () => setEditing(true)

    const fullName = overview.full_name || search?.name || t("form.driver")
    const initials = `${overview.first_name?.[0] ?? ""}${overview.last_name?.[0] ?? ""}`.toUpperCase()
    const balance = num(overview.computed_balance_uzs)
    const salaryDue = num(overview.salary_due_uzs)
    const licenseExpired =
        !!overview.driver_license_date &&
        new Date(overview.driver_license_date) < new Date()
    const experience = formatExperience(
        t,
        overview.experience_months,
        overview.experience,
    )


    const tabs = [
        {
            value: "trips",
            label: (
                <span className="flex items-center gap-1.5">
                    {t("page.turnovers")}
                    <Badge variant="secondary">{trips?.length ?? 0}</Badge>
                </span>
            ),
            content: (
                <Card>
                    <CardContent className="p-4">
                        <DataTable
                            loading={tripsLoading}
                            columns={aylanmaCols}
                            data={trips ?? []}
                            numeration
                            viewAll
                            onRowClick={handleAylanmaClick}
                            wrapperClassName="p-0 bg-transparent"
                        />
                    </CardContent>
                </Card>
            ),
        },
        {
            value: "info",
            label: t("driver_profile.info"),
            content: (
                <DriverInfoTab overview={overview} experience={experience} licenseExpired={licenseExpired} />
            ),
        },
    ]

    return (
        <div className="space-y-3 pb-6">
            <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <Button aria-label={t("actions.back")}
                        variant="default"
                        size="icon"
                        onClick={() => navigate({ to: "/haydovchilar" })}
                        className="shrink-0"
                    >
                        <ArrowLeft size={18} />
                    </Button>
                    <h1 className="text-xl font-semibold">{t("driver_profile.title")}</h1>
                </div>
                {canEdit && (
                    <Button aria-label={t("actions.edit")} onClick={handleEdit}>
                        <Edit size={18} />
                    </Button>
                )}
            </div>

            <DriverHeaderCard
                overview={overview}
                fullName={fullName}
                initials={initials}
                experience={experience}
                licenseExpired={licenseExpired}
                balance={balance}
                salaryDue={salaryDue}
            />

            <ParamTabs options={tabs} paramName="driver_tab" />

        </div>
    )
}
