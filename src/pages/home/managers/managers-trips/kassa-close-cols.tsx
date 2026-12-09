import { formatDateTime } from "@/lib/format-date"
import { formatMoney, formatMoneyText } from "@/lib/format-money"
import { ColumnDef } from "@tanstack/react-table"
import { SalaryMissingBadge } from "@/components/custom/salary-missing-badge"

import type { TFunction } from "i18next"
import type { EmptyLegSalary, Expense, ExtraPaySalary, FlowRow, ManualSalary, SalaryOrder } from "./kassa-close-types"
import { route, salaryDiffers, salaryNeedsReason } from "./kassa-close-types"

export const expenseColumns = (t: TFunction): ColumnDef<Expense>[] => [
    { header: t("form.amount_total"), accessorKey: "amount", cell: ({ row }) => <span className="text-red-500 font-medium whitespace-nowrap">-{formatMoney(Number(row.original.amount))}</span> },
    { header: t("form.applies_to"), accessorKey: "category_name", cell: ({ row }) => row.original.category_name || "—" },
    { header: t("form.date"), accessorKey: "date", cell: ({ row }) => <span className="whitespace-nowrap text-muted-foreground">{formatDateTime(row.original.date)}</span> },
]

export const advanceColumns = (t: TFunction): ColumnDef<FlowRow>[] => [
    { header: t("form.amount_total"), accessorKey: "amount", meta: { className: "w-px whitespace-nowrap" }, cell: ({ row }) => <span className="text-green-600 font-medium whitespace-nowrap">+{formatMoney(Number(row.original.amount))}</span> },
    { header: t("trips.kclose.what_for"), id: "kind", meta: { className: "w-full" }, cell: ({ row }) => row.original.comment || t("trips.kclose.advance") },
    { header: t("form.date"), accessorKey: "created", meta: { className: "w-px whitespace-nowrap" }, cell: ({ row }) => <span className="whitespace-nowrap text-muted-foreground">{formatDateTime(row.original.created)}</span> },
]

export const incomeColumns = (t: TFunction): ColumnDef<FlowRow>[] => [
    { header: t("form.amount_total"), accessorKey: "amount", cell: ({ row }) => <span className="text-green-600 font-medium whitespace-nowrap">+{formatMoney(Number(row.original.amount))}</span> },
    { header: t("trips.kclose.trip"), id: "route", cell: ({ row }) => route(row.original.loading_name, row.original.unloading_name) },
    { header: t("form.date"), accessorKey: "created", cell: ({ row }) => <span className="whitespace-nowrap text-muted-foreground">{formatDateTime(row.original.created)}</span> },
]

// G-28: tarifdan farqli summa qizil (G-97: tarif topilmagani ham qizil); sabab (yoki «sabab kiriting») ostida
const SalaryCell = ({ t, row, amount, reason }: { t: TFunction; row: SalaryOrder; amount: number; reason: string | undefined }) => {
    const differs = salaryDiffers(row, amount)
    const missing = salaryNeedsReason(row, amount) && !reason?.trim()
    return (
        <div className="flex flex-col">
            <span className={differs || row.salary_missing ? "font-medium whitespace-nowrap text-destructive" : "font-medium whitespace-nowrap"}>{formatMoney(amount)}</span>
            {differs && reason?.trim() && <span className="text-xs text-destructive max-w-48 truncate" title={reason}>{t("trips.kclose.salary_reason_short", { reason })}</span>}
            {missing && <span className="text-xs text-destructive">{t("trips.kclose.salary_reason_required")}</span>}
        </div>
    )
}

export const salaryColumns = (t: TFunction, salaries: Record<number, number>, reasons: Record<number, string> = {}): ColumnDef<SalaryOrder>[] => [
    { header: t("trips.kclose.salary"), id: "amount", cell: ({ row }) => <SalaryCell t={t} row={row.original} amount={salaries[row.original.order] ?? 0} reason={reasons[row.original.order]} /> },
    { header: t("trips.kclose.trip"), accessorKey: "route" },
    { header: t("trips.kclose.state"), accessorKey: "status_label", cell: ({ row }) => row.original.status_label || "—" },
    // G-97/G-10: tarif topilmagan reys — haydovchi reyslari jadvalidagi bilan bir xil belgi
    { header: t("trips.kclose.by_tariff"), accessorKey: "tariff", cell: ({ row }) => row.original.salary_missing ? <SalaryMissingBadge fromPlace={row.original.tariff_from_place} reason={row.original.salary_missing_label} /> : <div className="flex flex-col"><span className="text-muted-foreground whitespace-nowrap">{row.original.tariff != null ? formatMoney(Number(row.original.tariff)) : "—"}</span>{row.original.manual_tariff_differs && <span className="text-xs text-amber-600 whitespace-nowrap">{t("trips.kclose.manual_tariff_differs")}</span>}</div> },
    { header: t("form.date"), accessorKey: "date", cell: ({ row }) => <span className="whitespace-nowrap text-muted-foreground">{row.original.date || "—"}</span> },
]

export const emptyLegColumns = (t: TFunction): ColumnDef<EmptyLegSalary["legs"][number]>[] => [
    { header: t("form.amount_total"), accessorKey: "amount", cell: ({ row }) => <span className="font-medium whitespace-nowrap">{formatMoney(Number(row.original.amount))}</span> },
    { header: t("form.direction"), accessorKey: "route" },
    { header: t("trips.units.km_title"), accessorKey: "km", cell: ({ row }) => <span className="whitespace-nowrap">{row.original.km != null ? `${formatMoneyText(Number(row.original.km))} ${t("trips.units.km")}` : "—"}</span> },
    { header: t("form.date"), accessorKey: "start", cell: ({ row }) => <span className="whitespace-nowrap text-muted-foreground">{formatDateTime(row.original.start ?? undefined)}</span> },
]

export const extraPayColumns = (t: TFunction): ColumnDef<ExtraPaySalary["orders"][number]>[] => [
    { header: t("form.amount_total"), accessorKey: "amount", cell: ({ row }) => <span className="font-medium whitespace-nowrap">{formatMoney(Number(row.original.amount))}</span> },
    { header: t("trips.kclose.trip"), accessorKey: "route" },
    { header: t("form.comment"), accessorKey: "comment", cell: ({ row }) => row.original.comment || "—" },
    { header: t("form.date"), accessorKey: "date", cell: ({ row }) => <span className="whitespace-nowrap text-muted-foreground">{row.original.date || "—"}</span> },
]

export const manualColumns = (t: TFunction): ColumnDef<ManualSalary["rows"][number]>[] => [
    { header: t("form.amount_total"), accessorKey: "amount", cell: ({ row }) => <span className="font-medium whitespace-nowrap">{formatMoney(Number(row.original.amount))}</span> },
    { header: t("form.comment"), accessorKey: "comment", cell: ({ row }) => row.original.comment || "—" },
    { header: t("form.date"), accessorKey: "date", cell: ({ row }) => <span className="whitespace-nowrap text-muted-foreground">{row.original.date || "—"}</span> },
]

