import { formatPhoneNumber } from "@/pages/home/settings/customers/phone-number"
import { Calendar, CalendarClock, MessageSquareText, Phone, Plane, Truck, User } from "lucide-react"
import { useTranslation } from "react-i18next"
import { DriverOverview, formatMoneyText, formatDate, num } from "./detail-types"
import { HeadRow, SumRow } from "./detail-parts"

export const DriverHeaderCard = ({
    overview,
    fullName,
    initials,
    experience,
    licenseExpired,
    balance,
    salaryDue,
}: {
    overview: DriverOverview
    fullName: string
    initials: string
    experience: React.ReactNode
    licenseExpired: boolean
    balance: number
    salaryDue: number
}) => {
    const { t } = useTranslation()
    return (
            <div className="bg-card shadow-sm border relative rounded-lg p-4">
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
                    <div className="xl:col-span-2 flex flex-col sm:flex-row items-start gap-6">
                        <div className="w-full sm:w-[160px] h-[180px] rounded-lg border flex items-center justify-center bg-muted text-4xl font-semibold text-muted-foreground shrink-0 overflow-hidden">
                            {overview.photo ?
                                <img
                                    src={overview.photo}
                                    alt={fullName}
                                    className="w-full h-full object-cover object-center"
                                />
                            :   initials || <User size={48} />}
                        </div>
                        <div className="flex-1 flex flex-col gap-1.5">
                            <div className="font-bold text-2xl mb-2 flex items-center gap-2 flex-wrap">
                                <span>{fullName}</span>
                                {overview.can_go_abroad && (
                                    <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-xs font-semibold text-emerald-600">
                                        <Plane size={13} />
                                        {t("form.can_go_abroad")}
                                    </span>
                                )}
                            </div>
                            <HeadRow icon={<Phone size={16} />} label={t("form.phone")}>
                                {overview.phone ?
                                    <a href={`tel:${overview.phone}`} className="hover:text-primary">
                                        {formatPhoneNumber(overview.phone)}
                                    </a>
                                :   "—"}
                            </HeadRow>
                            <HeadRow icon={<Truck size={16} />} label={t("driver_profile.last_vehicle")}>
                                {overview.last_trip?.vehicle_plate || "—"}
                            </HeadRow>
                            <HeadRow icon={<Calendar size={16} />} label={t("form.hired_at")}>
                                {overview.hired_at ? `${formatDate(overview.hired_at)}${experience ? ` · ${experience}` : ""}` : "—"}
                            </HeadRow>
                            <HeadRow icon={<CalendarClock size={16} />} label={t("form.license_expiry")}>
                                {overview.driver_license_date ?
                                    <span className={licenseExpired ? "text-red-500 font-medium" : undefined}>
                                        {formatDate(overview.driver_license_date)}
                                    </span>
                                :   "—"}
                            </HeadRow>
                            {overview.note && (
                                <HeadRow icon={<MessageSquareText size={16} />} label={t("note.title")}>
                                    <span className="line-clamp-2">{overview.note}</span>
                                </HeadRow>
                            )}
                        </div>
                    </div>
                    <div className="xl:col-span-1">
                        <div className="flex-col border p-4 rounded-lg flex gap-2 h-full">
                            <SumRow label={t("page.turnovers")}>
                                {overview.completed_trips}/{overview.total_trips}
                            </SumRow>
                            <SumRow label={t("page.trips")}>
                                {overview.completed_orders}
                            </SumRow>
                            <SumRow label={t("fleet.drivers.revenue_cash")}>
                                <span className="text-green-600">{formatMoneyText(num(overview.revenue_uzs))}</span>
                            </SumRow>
                            <SumRow label={t("fleet.drivers.fuel_l_100km")}>
                                {num(overview.fuel_per_100km) > 0 ? num(overview.fuel_per_100km).toFixed(1) : "—"}
                            </SumRow>
                            <SumRow label={t("fleet.drivers.fuel_gas_100km")}>
                                {num(overview.fuel_gas_per_100km) > 0 ? num(overview.fuel_gas_per_100km).toFixed(1) : "—"}
                            </SumRow>
                            <div className="flex w-full gap-2 items-center justify-between mt-auto pt-1">
                                <span className="font-semibold">{t("fleet.drivers.cash_in_hand")}</span>
                                <span className={`text-xl font-bold tabular-nums ${balance < 0 ? "text-red-500" : balance > 0 ? "text-green-500" : "text-muted-foreground"}`}>
                                    {formatMoneyText(balance)}
                                </span>
                            </div>
                            {overview.salary_due_uzs !== undefined && (
                            <div className="flex w-full gap-2 items-center justify-between">
                                <span className="font-semibold">{t("fleet.drivers.salary_due")}</span>
                                <span className={`text-xl font-bold tabular-nums ${salaryDue > 0 ? "text-amber-600" : salaryDue < 0 ? "text-red-500" : "text-muted-foreground"}`}>
                                    {formatMoneyText(salaryDue)}
                                </span>
                            </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
    )
}
