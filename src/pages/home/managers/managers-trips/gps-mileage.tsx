import { useEffect, useRef } from "react"
import { AlertTriangle } from "lucide-react"
import { useTranslation } from "react-i18next"
import { MANAGERS_TRIPS } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"

/** G-44: GPS va spidometr farqi shundan oshsa sariq ogohlantirish (10%). */
export const GPS_DIFF_WARN = 0.1

export type GpsMileage = {
    gps_km: number | null
    odometer_estimate: number | null
    start_mileage: number | null
    reason: string | null
}

const isGpsMileage = (v: unknown): v is GpsMileage =>
    !!v && !Array.isArray(v) && typeof v === "object" && "odometer_estimate" in v && "reason" in v

/** Spidometr yurgan km (oxirgi - boshlang'ich) GPS km dan necha foiz farq qiladi (0.12 = 12%); hisoblab bo'lmasa null. */
export const gpsDiffRatio = (gpsKm: number | null | undefined, startMileage: number | null | undefined, endMileage: unknown): number | null => {
    const end = Number(endMileage)
    if (!gpsKm || gpsKm <= 0 || !end || end <= 0) return null
    const odometerKm = end - (Number(startMileage) || 0)
    return Math.abs(odometerKm - gpsKm) / gpsKm
}

type HookArgs = {
    tripId: number | string | undefined
    /** Yopish sanasi (yyyy-MM-dd); bo'sh = bugun */
    date: string | undefined
    getEndMileage: () => unknown
    setEndMileage: (v: number | undefined) => void
}

/** Aylanma yopilayotganda GPS taxminini oladi va oxirgi probeg maydoni bo'sh (yoki avto-qo'yilgan) bo'lsa to'ldiradi. */
export function useGpsMileage({ tripId, date, getEndMileage, setEndMileage }: HookArgs): GpsMileage | null {
    const { data } = useGet<unknown>(tripId ? `${MANAGERS_TRIPS}/${tripId}/gps-mileage` : "", {
        params: { date },
        enabled: !!tripId,
    })
    const gps = isGpsMileage(data) ? data : null
    const autoRef = useRef<number | null>(null)
    useEffect(() => {
        if (!gps) return
        const current = Number(getEndMileage()) || 0
        const prevAuto = autoRef.current
        if (current && current !== prevAuto) return // menejer o'zi kiritgan qiymatga tegilmaydi
        if (gps.odometer_estimate != null) {
            setEndMileage(gps.odometer_estimate)
            autoRef.current = gps.odometer_estimate
        } else if (prevAuto != null) {
            setEndMileage(undefined)
            autoRef.current = null
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- faqat server javobi o'zgarganda to'ldiriladi; getEndMileage/setEndMileage har render yangi funksiya
    }, [gps?.odometer_estimate, gps?.reason])
    return gps
}

export function GpsMileageHint({ gps, endMileage }: { gps: GpsMileage | null; endMileage: unknown }) {
    const { t } = useTranslation()
    if (!gps) return null
    if (gps.reason === "past_date") {
        return <p className="text-xs text-muted-foreground">{t("trips.finish.gps_past_date")}</p>
    }
    if (gps.gps_km == null) return null
    const ratio = gpsDiffRatio(gps.gps_km, gps.start_mileage, endMileage)
    const warn = ratio != null && ratio > GPS_DIFF_WARN
    return (
        <div className="space-y-1 text-xs">
            <p className="text-muted-foreground">{t("trips.finish.gps_km_label", { km: gps.gps_km })}</p>
            {warn && (
                <p role="alert" className="flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 py-1 text-amber-800 dark:bg-amber-950/20 dark:text-amber-300">
                    <AlertTriangle size={14} />
                    {t("trips.finish.gps_diff_warning", { pct: Math.round(ratio * 100) })}
                </p>
            )}
        </div>
    )
}
