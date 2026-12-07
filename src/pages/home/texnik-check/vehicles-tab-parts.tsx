import { Badge } from "@/components/ui/badge"
import Select from "@/components/ui/select"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import {
    TECHNICAL_INSPECT,
    TECHNICAL_INSPECT_INSTALLED,
} from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { usePost } from "@/hooks/usePost"
import { formatMoney } from "@/lib/format-money"
import { sumMoneyBy } from "@/lib/money-math"
import { handleFormError } from "@/lib/show-form-errors"
import { cn } from "@/lib/utils"
import { useQueryClient } from "@tanstack/react-query"
import { useSearch } from "@tanstack/react-router"
import { endOfMonth, format, startOfMonth } from "date-fns"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { fmtDate } from "../ombor/utils"
import { expenseNote, lifespanHint, type VehicleExpenseRow } from "./cols"
import { ExpenseBreakdown, expenseParts } from "./expense-breakdown"
import type { ListResponse } from '@/types/others'
import type { GarageState, InstalledItem, VehicleRow } from "./vehicles-tab-types"

const STATUS_CLASS: Record<string, string> = {
    expired: "bg-red-600/15 text-red-600",
    soon: "bg-amber-500/15 text-amber-600",
    ok: "bg-emerald-600/15 text-emerald-600",
}

export const StatusBadge = ({ item }: { item: InstalledItem }) => {
    const { t } = useTranslation()
    if (!item.status || !item.expires_at) {
        return <span className="text-muted-foreground">—</span>
    }
    return (
        <span
            className={cn(
                "inline-flex rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap",
                STATUS_CLASS[item.status],
            )}
        >
            {item.status === "ok" ?
                t("texnik.vehicles.ok")
            :   lifespanHint(item.days_left)}
        </span>
    )
}

const GARAGE_STATE_LABEL: Record<GarageState, string> = {
    garaj: "status.in_garage",
    remont: "status.repair",
}

export const GarageStateCell = ({ row, canControl }: { row: VehicleRow; canControl: boolean }) => {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const { mutate, isPending } = usePost({
        onSuccess: () => {
            toast.success(t("texnik.vehicles.state_changed"))
            queryClient.invalidateQueries({
                predicate: (q) => String(q.queryKey[0]).startsWith(TECHNICAL_INSPECT_INSTALLED),
            })
        },
        onError: (e: unknown) => handleFormError(e),
    })
    const info = row.garage_state
    if (!info) return <span className="text-muted-foreground">—</span>
    if (info.on_reys) {
        return <Badge variant="outline">{t("texnik.vehicles.state_on_reys")}</Badge>
    }
    if (!canControl) {
        return info.state ?
                <Badge variant="outline">{t(GARAGE_STATE_LABEL[info.state])}</Badge>
            :   <span className="text-muted-foreground">—</span>
    }
    return (
        <div className="w-36" onClick={(e) => e.stopPropagation()}>
            <Select
                value={info.state ?? ""}
                setValue={(state: string) =>
                    mutate(`${TECHNICAL_INSPECT}/vehicles/${row.id}/state`, { state })
                }
                disabled={isPending}
                placeholder={t("texnik.vehicles.state_choose")}
                label={t("texnik.vehicles.state")}
                options={(Object.keys(GARAGE_STATE_LABEL) as GarageState[]).map((id) => ({
                    id,
                    name: t(GARAGE_STATE_LABEL[id]),
                }))}
                valueKey="id"
                labelKey="name"
            />
        </div>
    )
}

export const VehicleExpenses = ({
    vehicleId,
    onOpen,
}: {
    vehicleId: number
    onOpen: (row: VehicleExpenseRow) => void
}) => {
    const { t } = useTranslation()
    const search = useSearch({ strict: false }) as Record<string, unknown>
    const hasRange = !!search.from_date || !!search.to_date
    const now = new Date()
    const { data, isLoading } = useGet<ListResponse<VehicleExpenseRow>>(TECHNICAL_INSPECT, {
        params: {
            vehicle: vehicleId,
            from_date: hasRange ? search.from_date || undefined : format(startOfMonth(now), "yyyy-MM-dd"),
            to_date: hasRange ? search.to_date || undefined : format(endOfMonth(now), "yyyy-MM-dd"),
            page_size: 10000,
        },
    })
    const rows = data?.results ?? []
    const total = sumMoneyBy(rows, (r) => expenseParts(r).total)

    if (isLoading) {
        return <p className="py-6 text-center text-sm text-muted-foreground">…</p>
    }
    if (rows.length === 0) {
        return (
            <p className="py-6 text-center text-sm text-muted-foreground">
                {t("texnik.vehicles.no_expenses")}
            </p>
        )
    }
    return (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>{t("form.date")}</TableHead>
                    <TableHead>{t("form.expense_type")}</TableHead>
                    <TableHead>{t("form.comment")}</TableHead>
                    <TableHead className="text-right">{t("form.amount")}</TableHead>
                    <TableHead>{t("form.lifespan")}</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {rows.map((r) => (
                    <TableRow key={r.id} className="cursor-pointer" onClick={() => onOpen(r)}>
                        <TableCell className="whitespace-nowrap">{fmtDate(r.date)}</TableCell>
                        <TableCell>{r.category_name || "—"}</TableCell>
                        <TableCell className="max-w-64 text-muted-foreground">
                            <span className="line-clamp-2" title={expenseNote(r)}>
                                {expenseNote(r) || "—"}
                            </span>
                        </TableCell>
                        <TableCell className="text-right min-w-44">
                            <ExpenseBreakdown row={r} />
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                            {r.lifespan ? fmtDate(r.lifespan) : "—"}
                        </TableCell>
                    </TableRow>
                ))}
                <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={3} className="font-semibold">
                        {t("texnik.breakdown.total")}
                    </TableCell>
                    <TableCell className="text-right font-semibold text-red-600 tabular-nums whitespace-nowrap">
                        {formatMoney(total)}
                    </TableCell>
                    <TableCell />
                </TableRow>
            </TableBody>
        </Table>
    )
}
