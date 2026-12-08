import { sumMoney, subMoney } from "@/lib/money-math"
import { MANAGERS_CASHFLOW, MANAGERS_ORDERS } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { useQueryClient } from "@tanstack/react-query"
import { useEffect, useMemo, useState } from "react"
import type { TFunction } from "i18next"
import { parseWholeAmount } from "@/lib/amount-input"
import { roundMoney } from "@/lib/number-format"
import { DELETE_MODAL, EDIT_MODAL, ORDER_STATUS, SALARY_MODAL, route, salaryNeedsReason, type Expense, type FlowRow, type KassaCloseState, type OrderRow, type Preview, type SalaryOrder } from "./kassa-close-types"

// KassaCloseSection holati: so'rovlar, ish haqi/hisob-kitob, ota-komponentga onChange (tartib o'zgarmagan)
export function useKassaCloseData({ tripId, closeDate, onChange, t }: {
    tripId?: number | undefined
    closeDate?: string | undefined
    onChange: (s: KassaCloseState) => void
    t: TFunction
}) {
    const previewUrl = `checkout/kassa-v2/trips/${tripId}/close-preview`
    const qc = useQueryClient()
    const { data: preview, isLoading } = useGet<Preview>(previewUrl, { params: { date: closeDate }, enabled: !!tripId, options: { staleTime: 0, gcTime: 0, retry: closeDate ? false : 3 } })
    const { data: categories } = useGet<{ id: number; name: string }[]>("checkout/kassa-v2/expense-categories")
    const { data: flows } = useGet<{ results: FlowRow[] }>(MANAGERS_CASHFLOW, {
        params: { trip: tripId, action: "1,2", driver: true, page_size: 100000 },
        enabled: !!tripId,
        options: { queryKey: [MANAGERS_CASHFLOW, "kassa-close", tripId] },
    })
    const { data: orders } = useGet<{ results: OrderRow[] }>(MANAGERS_ORDERS, { params: { trip: tripId, page_size: 10000 }, enabled: !!tripId })
    const { data: pendingReqs } = useGet<{ results: { amount: string }[] }>("checkout/kassa-v2/requests", {
        params: { trip: tripId, kind: "avans,qoshimcha", status: "10" },
        enabled: !!tripId,
    })

    const [salaries, setSalaries] = useState<Record<number, number>>({})
    // G-28: tarifdan farqli oylik sababi (buyurtma bo'yicha)
    const [reasons, setReasons] = useState<Record<number, string>>({})
    const [selected, setSelected] = useState<Expense | null>(null)
    const [salaryRow, setSalaryRow] = useState<SalaryOrder | null>(null)
    const edit = useModal(EDIT_MODAL)
    const del = useModal(DELETE_MODAL)
    const salaryModal = useModal(SALARY_MODAL)

    const refresh = () =>
        qc.invalidateQueries({
            predicate: (q) => {
                const k = String(q.queryKey[0])
                return k === previewUrl || k.includes("cashflow") || k.startsWith("checkout/kassa-v2")
            },
        })

    const keptFlows = useMemo(() => {
        const all = flows?.results ?? []
        if (!closeDate) return all
        const limit = new Date(`${closeDate}T23:59:59+05:00`).getTime()
        return all.filter((f) => new Date(f.created).getTime() <= limit)
    }, [flows, closeDate])
    const advances = useMemo(() => keptFlows.filter((f) => f.action === 2), [keptFlows])
    const incomes = useMemo(() => keptFlows.filter((f) => f.action === 1), [keptFlows])
    const pendingCount = pendingReqs?.results?.length ?? 0
    const pendingSum = sumMoney((pendingReqs?.results ?? []).map((r) => r.amount))

    const salaryHidden = !!preview?.salary_hidden
    const salaryRows = useMemo<SalaryOrder[]>(() => {
        if (preview?.salary_hidden) return [] // G-104: ruxsatsiz — oylik qatorlari yo'q
        if (preview?.salary_orders) return preview.salary_orders
        return (orders?.results ?? []).map((o) => ({
            order: o.id,
            route: route(o.loading_name, o.unloading_name),
            date: o.date ?? null,
            status_label: o.status != null && ORDER_STATUS[o.status] ? t(ORDER_STATUS[o.status]!) : null,
            tariff: null,
            amount: null,
        }))
    }, [preview, orders, t])

    useEffect(() => {
        const init: Record<number, number> = {}
        salaryRows.forEach((r) => { init[r.order] = Number(r.amount ?? r.tariff ?? 0) })
        setSalaries(init)
        setReasons({})
    }, [salaryRows])
    const reasonMissing = salaryRows.some((r) => salaryNeedsReason(r, Number(salaries[r.order]) || 0) && !reasons[r.order]?.trim())

    const emptyLegs = preview?.empty_leg_salary
    const emptyLegAmount = Number(emptyLegs?.amount ?? 0)
    const extraPay = preview?.extra_pay_salary
    const extraPayAmount = Number(extraPay?.amount ?? 0)
    const manualSalary = preview?.manual_salary
    const manualAmount = Number(manualSalary?.amount ?? 0)
    const salaryTotal = sumMoney(Object.values(salaries).map((v) => Number(v) || 0))
    const due = preview ? Number(preview.due) : 0
    // G-104: oylik yashirin bo'lsa «oladi/beradi» serverdan (net = due - oylik), pul hisobi o'zgarmaydi
    const net = salaryHidden ? Number(preview?.net ?? 0) : subMoney(subMoney(subMoney(subMoney(due, salaryTotal), emptyLegAmount), extraPayAmount), manualAmount)
    const [settle, setSettle] = useState<number | "">("")
    // Yozilayotgan matn (minglik ajratgichlar harfma-harf yozilishi mumkin); tekshiruv blur/saqlashda
    const [settleRaw, setSettleRaw] = useState<string | null>(null)
    const settleParsed = settleRaw === null ? null : parseWholeAmount(settleRaw)
    const settleBad = !!settleParsed && !settleParsed.ok && settleParsed.reason !== "empty"
    useEffect(() => { setSettle(Math.abs(roundMoney(net))); setSettleRaw(null) }, [net])
    const settleNow = net > 0 ? Math.min(Number(settle) || 0, roundMoney(net)) : Math.abs(roundMoney(net))
    const carryOut = Math.abs(roundMoney(net)) - settleNow
    const carryIn = Number(preview?.carry_in ?? 0)
    const carryAvans = carryIn > 0 ? carryIn : 0
    const carrySrc = preview?.carry_from?.find((c) => Number(c.amount) > 0)
    const dmy = (d: string | null) => (d ? d.slice(0, 10).split("-").reverse().join(".") : "…")
    const carryLabel = carrySrc
        ? `${t("trips.kclose.carry_in_avans")} · ${t("trips.kirim.carry_from_trip", { from: dmy(carrySrc.start), to: dmy(carrySrc.end) })}`
        : t("trips.kclose.carry_in_avans")
    const advanceRows = useMemo<FlowRow[]>(() => carryAvans > 0
        ? [{ id: 0, action: 2, amount: carryAvans, comment: carryLabel, created: "", loading_name: null, unloading_name: null, payment_type_name: null }, ...advances]
        : advances, [advances, carryAvans, carryLabel])

    useEffect(() => {
        onChange({
            ready: !!preview && !preview.out_of_range?.length && !settleBad && !reasonMissing,
            amount: net,
            settle: settleNow,
            salary: salaryTotal + emptyLegAmount + extraPayAmount + manualAmount,
            salaries: salaryHidden ? undefined : Object.entries(salaries).map(([order, value]) => {
                const reason = reasons[Number(order)]?.trim()
                return { order: Number(order), amount: Number(value) || 0, ...(reason ? { reason } : {}) }
            }),
            expenses: [],
        })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onChange ota-komponentning har renderda yangi funksiyasi; qo'shilsa ota setState -> qayta render -> onChange sikli
    }, [preview, salaryHidden, net, settleNow, settleBad, salaryTotal, emptyLegAmount, extraPayAmount, manualAmount, salaries, reasons, reasonMissing])

    return { salaryHidden, previewUrl, preview, isLoading, categories, salaries, setSalaries, reasons, setReasons, selected, setSelected, salaryRow, setSalaryRow, edit, del, salaryModal, refresh, incomes, pendingCount, pendingSum, salaryRows, emptyLegs, emptyLegAmount, extraPay, extraPayAmount, manualSalary, manualAmount, salaryTotal, due, net, settle, setSettle, settleRaw, setSettleRaw, settleParsed, settleBad, settleNow, carryOut, carryIn, carryAvans, advanceRows }
}
