import { useState } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import axiosInstance from "@/services/axios-instance"

export const usePetrolReport = () => {
    const { t } = useTranslation()
    const [isDownloading, setIsDownloading] = useState(false)
    const [reportOpen, setReportOpen] = useState(false)
    const [reportYear, setReportYear] = useState(new Date().getFullYear())

    const MONTHS = [
        [t("settings.common.month_short_1"), t("settings.common.month_short_2"), t("settings.common.month_short_3"), t("settings.common.month_short_4")],
        [t("settings.common.month_short_5"), t("settings.common.month_short_6"), t("settings.common.month_short_7"), t("settings.common.month_short_8")],
        [t("settings.common.month_short_9"), t("settings.common.month_short_10"), t("settings.common.month_short_11"), t("settings.common.month_short_12")],
    ]

    const handleMonthSelect = async (monthIdx: number) => {
        const now = new Date()
        const isFuture = reportYear > now.getFullYear() ||
            (reportYear === now.getFullYear() && monthIdx > now.getMonth())
        if (isFuture) {
            toast.warning(t("page.no_data_period"))
            return
        }
        const month = `${reportYear}-${String(monthIdx + 1).padStart(2, "0")}`
        setReportOpen(false)
        setIsDownloading(true)
        try {
            const response = await axiosInstance.get("petrol-stations/fuel-report/", {
                responseType: "blob",
                params: { month },
            })
            const blob = new Blob([response.data])
            const url = window.URL.createObjectURL(blob)
            const a = document.createElement("a")
            a.href = url
            a.download = `zapravka-${month}.xlsx`
            document.body.appendChild(a)
            a.click()
            a.remove()
            window.URL.revokeObjectURL(url)
        } finally {
            setIsDownloading(false)
        }
    }

    return {
        open: reportOpen,
        onOpenChange: setReportOpen,
        year: reportYear,
        setYear: setReportYear,
        isDownloading,
        months: MONTHS,
        onSelect: handleMonthSelect,
    }
}
