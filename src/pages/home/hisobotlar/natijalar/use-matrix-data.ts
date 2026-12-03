import { useGet } from "@/hooks/useGet"
import { num } from "@/pages/home/kontragent/api"
import { MONTHLY_REPORTS, MonthlyReport } from "@/pages/home/moliyaviy-hisobot/api"
import { useNavigate, useSearch } from "@tanstack/react-router"
import { useEffect, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { Col, distOf, lastMonths, groupCols } from "./matrix-parts"

export function useMatrixData() {
    const { t } = useTranslation()
    const { data: list = [], isLoading } = useGet<MonthlyReport[]>(MONTHLY_REPORTS)
    // ko'rinish tanlovlari URL'da — «orqaga» bosilganda tiklanadi
    const search = useSearch({ from: "/_main" }) as Record<string, string | undefined>
    const navigate = useNavigate()
    const setParam = (k: string, v: string | undefined) =>
        navigate({ search: { ...search, [k]: v } as never, replace: true })
    const period = search.fin_p !== undefined ? Number(search.fin_p) : 6
    const setPeriod = (v: number) => setParam("fin_p", String(v))
    const [showDelta, setShowDelta] = useState(true)
    const group = (["m", "q", "y"].includes(search.fin_g ?? "") ? search.fin_g : "m") as "m" | "q" | "y"
    const setGroup = (v: "m" | "q" | "y") => setParam("fin_g", v === "m" ? undefined : v)
    const [open, setOpen] = useState<Record<string, boolean>>({})

    // eski → yangi (chapdan o'ngga), oxirida «Jami»
    const months = useMemo(() => {
        const src: Col[] = list.map((r) => ({ ...r, _dist: distOf(r) }))
        const s = [...src].sort((a, b) => a.month.localeCompare(b.month))
        return groupCols(period ? lastMonths(s, period) : s, group)
    }, [list, period, group])
    const monthCount = months.reduce((a, r) => a + (r._n ?? 1), 0)
    // ochilganda eng yangi oylar ko'rinsin (o'ngga surish)
    const scrollRef = useRef<HTMLDivElement>(null)
    useEffect(() => {
        const el = scrollRef.current
        if (el) el.scrollLeft = el.scrollWidth
    }, [months])

    const investors = useMemo(() => {
        const names = new Map<number, string>()
        list.forEach((r) => {
            ;(r.owners ?? []).forEach((o) => num(o.dividend) && names.set(o.kontragent, o.name))
            ;(r.shares ?? []).forEach((sh) => !names.has(sh.kontragent) && names.set(sh.kontragent, sh.name))
        })
        return [...names.entries()]
    }, [list])
    return { t, list, isLoading, period, setPeriod, showDelta, setShowDelta, group, setGroup, open, setOpen, months, monthCount, scrollRef, investors }
}
