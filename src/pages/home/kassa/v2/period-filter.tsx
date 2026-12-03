import { YearMonthRange } from "@/components/custom/year-month-range"
import { useNavigate, useSearch } from "@tanstack/react-router"
import { endOfMonth, format, startOfMonth } from "date-fns"
import { useEffect } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { isReversedRange } from "@/components/as-params/date-picker-range"
import { todayDate } from "@/lib/today-iso"

const DAY = "yyyy-MM-dd"

export const KassaPeriodFilter = () => {
    const navigate = useNavigate()
    const { t } = useTranslation()
    const search = useSearch({ from: "/_main" }) as Record<string, unknown>
    const from = search.from_date as string | undefined
    const to = search.to_date as string | undefined

    const setRange = (start?: string, end?: string, replace = false) =>
        navigate({ search: { ...search, from_date: start, to_date: end, page: undefined } as never, replace })

    const reversed = isReversedRange(from, to)

    useEffect(() => {
        if (reversed) {
            const now = todayDate()
            setRange(format(startOfMonth(now), DAY), format(endOfMonth(now), DAY), true)
            setTimeout(() => toast.warning(t("ui.date_picker.reversed_range"), { id: "reversed-date-range" }))
            return
        }
        if (!from && !to) {
            const now = todayDate()
            setRange(format(startOfMonth(now), DAY), format(endOfMonth(now), DAY), true)
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- setRange har renderda yangi funksiya; qo'shilsa navigate URL yangilanguncha takror chaqiriladi (qo'sh navigatsiya)
    }, [from, to, reversed])

    return <YearMonthRange className="w-full" selectClassName="!bg-muted/50" from={reversed ? undefined : from} to={reversed ? undefined : to} onChange={(a, b) => a && setRange(a, b)} />
}
