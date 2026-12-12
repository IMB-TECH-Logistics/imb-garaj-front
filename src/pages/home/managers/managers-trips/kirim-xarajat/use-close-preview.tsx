import { useGet } from "@/hooks/useGet"
import { useTranslation } from "react-i18next"
import { ExtraPayTarget } from "../../manager-reys/extra-pay-modal"

export type ClosePreview = {
        due: number
        net?: number | undefined // G-104: due - oylik (server)
        salary_hidden?: boolean | undefined
        carry_in?: number | undefined
        carry_from?: { trip: number; start: string | null; end: string | null; amount: number }[] | undefined
        salary_orders?: { order?: number | undefined; route?: string | undefined; date?: string | null | undefined; paid?: boolean | undefined; waived?: boolean | undefined; amount: number | null; tariff: number | null }[] | undefined
        empty_leg_salary?: { amount: number; legs: { id: number; route: string; start: string | null; amount: number }[] } | null | undefined
        extra_pay_salary?: { amount: number; orders: { order: number; route: string; date: string | null; comment: string | null; amount: number }[] } | null | undefined
        manual_salary?: { amount: number; rows: { id: number; date: string | null; comment: string | null; amount: number }[] } | null | undefined
        paid_extra_salary?: { amount: number; rows: { kind: "order" | "idle"; id: number; route: string; date: string | null; comment: string | null; amount: number }[] } | null | undefined
}

export type ExtraSalaryRow = {
    key: string
    route: string
    date: string | null
    comment: string | null
    amount: number
    paid: boolean
    target: ExtraPayTarget
}

export type PendingSalaryRow = { key: string; order: number | null; route: string; date: string | null; amount: number; waived: boolean; canWaive: boolean }

export function useClosePreview({ tripId, hideToggle, salarySum, salaryOrderIds = [] }: {
    tripId?: number | undefined
    hideToggle?: boolean | undefined
    salarySum: number
    salaryOrderIds?: number[] | undefined
}) {
    const { t } = useTranslation()
    const { data: closePreview } = useGet<ClosePreview>(
        `checkout/kassa-v2/trips/${tripId}/close-preview`,
        { enabled: !!tripId && !!hideToggle, options: { retry: false } },
    )
    const extraSalarySum = closePreview ?
        Number(closePreview.empty_leg_salary?.amount ?? 0) + Number(closePreview.extra_pay_salary?.amount ?? 0) + Number(closePreview.manual_salary?.amount ?? 0)
    :   0
    const salaryCardExtra = extraSalarySum - Number(closePreview?.manual_salary?.amount ?? 0) + Number(closePreview?.paid_extra_salary?.amount ?? 0)
    const pendingSalaryRows: PendingSalaryRow[] = (closePreview?.salary_orders ?? [])
        .filter((r) => !r.paid && (r.waived || Number(r.amount ?? r.tariff ?? 0) > 0))
        .map((r, i) => ({
            key: `s${r.order ?? i}`,
            order: r.order ?? null,
            route: r.route ?? "—",
            date: r.date ?? null,
            amount: Number(r.amount ?? r.tariff ?? 0),
            waived: !!r.waived,
            canWaive: r.order != null && r.waived !== undefined, // eski server `waived` yubormaydi — tugma ko'rinmaydi
        }))
    const salaryCardTotal = salarySum + salaryCardExtra + pendingSalaryRows
        .filter((r) => r.order == null || !salaryOrderIds.includes(r.order))
        .reduce((a, r) => a + r.amount, 0)
    const extraSalaryRows: ExtraSalaryRow[] = closePreview ?
        [
            ...(closePreview.extra_pay_salary?.orders ?? []).map((r) => ({
                key: `o${r.order}`, route: r.route, date: r.date, comment: r.comment, amount: Number(r.amount), paid: false,
                target: { kind: "order" as const, id: r.order, title: t("trips.reys_cols.extra_pay_title"), route: r.route, amount: r.amount, comment: r.comment },
            })),
            ...(closePreview.empty_leg_salary?.legs ?? []).map((r) => ({
                key: `l${r.id}`, route: r.route, date: r.start, comment: null as string | null, amount: Number(r.amount), paid: false,
                target: { kind: "idle" as const, id: r.id, title: t("trips.reys_cols.empty_run_pay"), route: r.route, amount: r.amount, comment: null },
            })),
            ...(closePreview.paid_extra_salary?.rows ?? []).map((r) => ({
                key: `p${r.kind}${r.id}`, route: r.route, date: r.date, comment: r.comment, amount: Number(r.amount), paid: true,
                target: {
                    kind: r.kind,
                    id: r.id,
                    title: r.kind === "order" ? t("trips.reys_cols.extra_pay_title") : t("trips.reys_cols.empty_run_pay"),
                    route: r.route,
                    amount: r.amount,
                    comment: r.comment,
                },
            })),
        ]
    :   []
    // G-104: oylik yashirin bo'lsa qoldiq serverdagi net dan (oylikni ayirib hisoblab bo'lmaydi)
    const profit = closePreview?.salary_hidden ? Number(closePreview.net ?? 0)
    : closePreview ?
        Number(closePreview.due) - extraSalarySum -
            (closePreview.salary_orders ?
                closePreview.salary_orders.reduce((a, r) => a + Number(r.amount ?? r.tariff ?? 0), 0)
            :   salarySum)
    :   null
    const carryAvans = Math.max(Number(closePreview?.carry_in ?? 0), 0)
    const carryFrom = (closePreview?.carry_from ?? []).filter((c) => Number(c.amount) > 0)
    return { closePreview, extraSalarySum, salaryCardTotal, pendingSalaryRows, extraSalaryRows, profit, carryAvans, carryFrom }
}
