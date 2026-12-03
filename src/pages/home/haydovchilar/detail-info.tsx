import { formatDriverLicense, formatPassportSerial } from "@/lib/format-driver-docs"
import { formatPhoneNumber } from "@/pages/home/settings/customers/phone-number"
import { AlertTriangle, Heart, HeartPulse, MapPin, Route, Scale, ShieldCheck, Wrench, Calendar, CalendarClock, Clock, CreditCard, IdCard, Phone, PhoneCall, Plane, Truck, User } from "lucide-react"
import { useTranslation } from "react-i18next"
import { DriverOverview, formatDate } from "./detail-types"
import { InfoField, InfoSection, relative } from "./detail-parts"

export const DriverInfoTab = ({
    overview,
    experience,
    licenseExpired,
}: {
    overview: DriverOverview
    experience: React.ReactNode
    licenseExpired: boolean
}) => {
    const { t } = useTranslation()
    const yesNo = (v?: boolean | null) =>
        v === true ? t("actions.yes")
        : v === false ? t("actions.no")
        : null
    const withNote = (v?: boolean | null, note?: string | null) =>
        yesNo(v) ?
            <span>
                {yesNo(v)}
                {note ? <span className="text-muted-foreground"> · {note}</span> : null}
            </span>
        :   null
    const jobs = overview.previous_jobs ?? []
    return (
                <div className="grid lg:grid-cols-2 gap-3">
                    <InfoSection title={t("driver_profile.personal")}>
                        <InfoField icon={<User size={16} />} label={t("form.first_name")} value={`${overview.first_name ?? ""} ${overview.last_name ?? ""} ${overview.middle_name ?? ""}`.trim()} />
                        <InfoField icon={<Calendar size={16} />} label={t("anketa.birth_date")} value={overview.birth_date ? formatDate(overview.birth_date) : null} />
                        <InfoField icon={<Heart size={16} />} label={t("anketa.marital_status")} value={overview.marital_status ? t(`anketa.marital.${overview.marital_status}`) : null} />
                        <InfoField icon={<MapPin size={16} />} label={t("anketa.address")} value={overview.address} />
                        <InfoField icon={<Phone size={16} />} label={t("form.phone")} value={overview.phone ? formatPhoneNumber(overview.phone) : null} />
                        <InfoField icon={<PhoneCall size={16} />} label={t("form.relative_phone_1")} value={relative(overview.relative_phone_1, overview.relative_contact_1)} />
                        <InfoField icon={<PhoneCall size={16} />} label={t("form.relative_phone_2")} value={relative(overview.relative_phone_2, overview.relative_contact_2)} />
                    </InfoSection>
                    <InfoSection title={t("nav.documents")}>
                        <InfoField icon={<IdCard size={16} />} label={t("form.passport")} value={formatPassportSerial(overview.passport_serial)} />
                        <InfoField icon={<IdCard size={16} />} label={t("form.jshshir")} value={overview.pinfl} />
                        <InfoField icon={<CreditCard size={16} />} label={t("form.license_number")} value={formatDriverLicense(overview.driver_license)} />
                        <InfoField
                            icon={<CalendarClock size={16} />}
                            label={t("form.license_expiry")}
                            value={
                                overview.driver_license_date ?
                                    <span className={licenseExpired ? "text-red-500 font-medium" : undefined}>
                                        {formatDate(overview.driver_license_date)}
                                    </span>
                                :   null
                            }
                        />
                        <InfoField icon={<CalendarClock size={16} />} label={t("anketa.license_issued")} value={overview.license_issued_date ? formatDate(overview.license_issued_date) : null} />
                        <InfoField icon={<CreditCard size={16} />} label={t("anketa.categories")} value={(overview.license_categories ?? []).join(", ")} />
                        <InfoField icon={<ShieldCheck size={16} />} label={t("anketa.adr")} value={yesNo(overview.has_adr)} />
                        <InfoField icon={<ShieldCheck size={16} />} label={t("anketa.international")} value={yesNo(overview.has_international)} />
                    </InfoSection>
                    <InfoSection title={t("driver_profile.work")}>
                        <InfoField icon={<Calendar size={16} />} label={t("form.hired_at")} value={overview.hired_at ? formatDate(overview.hired_at) : null} />
                        <InfoField icon={<Clock size={16} />} label={t("form.work_experience")} value={experience} />
                        <InfoField icon={<Truck size={16} />} label={t("driver_profile.last_vehicle")} value={overview.last_trip?.vehicle_plate} />
                        <InfoField
                            icon={<Plane size={16} />}
                            label={t("form.can_go_abroad")}
                            value={
                                overview.can_go_abroad ?
                                    <span className="font-medium text-emerald-600">{t("actions.yes")}</span>
                                :   <span className="text-muted-foreground">{t("actions.no")}</span>
                            }
                        />
                    </InfoSection>
                    <InfoSection title={t("anketa.skills")}>
                        <InfoField icon={<Truck size={16} />} label={t("anketa.vehicle_brands")} value={overview.vehicle_brands} />
                        <InfoField icon={<Wrench size={16} />} label={t("anketa.can_repair")} value={yesNo(overview.can_repair)} />
                        <InfoField icon={<Route size={16} />} label={t("anketa.long_trips")} value={yesNo(overview.ready_for_long_trips)} />
                    </InfoSection>
                    <InfoSection title={t("anketa.extra")}>
                        <InfoField icon={<AlertTriangle size={16} />} label={t("anketa.accident")} value={withNote(overview.had_accident, overview.accident_note)} />
                        <InfoField
                            icon={<HeartPulse size={16} />}
                            label={t("anketa.health_label")}
                            value={
                                overview.health ?
                                    <span>
                                        {t(`anketa.health.${overview.health}`)}
                                        {overview.health_note ? <span className="text-muted-foreground"> · {overview.health_note}</span> : null}
                                    </span>
                                :   overview.health_note || null
                            }
                        />
                        <InfoField icon={<Scale size={16} />} label={t("anketa.convicted")} value={withNote(overview.convicted, overview.convicted_note)} />
                    </InfoSection>
                    <InfoSection title={t("anketa.jobs")}>
                        {jobs.length === 0 ?
                            <span className="text-sm text-muted-foreground">—</span>
                        :   jobs.map((j, i) => (
                                <div key={i} className="text-sm border-b last:border-b-0 pb-2 last:pb-0">
                                    <div className="font-medium">{j.company || "—"}</div>
                                    <div className="text-muted-foreground">
                                        {[j.position, j.period, j.leave_reason && `${t("anketa.job_reason")}: ${j.leave_reason}`].filter(Boolean).join(" · ")}
                                    </div>
                                </div>
                            ))
                        }
                    </InfoSection>
                    <InfoSection title={t("note.title")}>
                        <p className="text-sm whitespace-pre-wrap">
                            {overview.note || <span className="text-muted-foreground">—</span>}
                        </p>
                    </InfoSection>
                </div>
    )
}
