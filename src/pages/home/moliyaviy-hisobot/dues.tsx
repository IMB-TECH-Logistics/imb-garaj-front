import DeleteModal from "@/components/custom/delete-modal"
import Modal from "@/components/custom/modal"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { useHasAction } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { useTenantRequest, withReadTenant } from "@/lib/tenant-scope"
import { cn } from "@/lib/utils"
import { useMonthLabel } from "@/pages/home/investor-hisob/view"
import { amountText, num, onApiError } from "@/pages/home/kontragent/api"
import axiosInstance from "@/services/axios-instance"
import { useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"
import { ChevronDown, ExternalLink, Paperclip, Plus, Trash2 } from "lucide-react"
import { Fragment, useState } from "react"
import { useTranslation } from "react-i18next"
import { DuePaymentForm } from "./due-payment-form"
import { DUE_DELETE_MODAL, DUE_GIVEN, DUE_PAYMENTS, DUE_PAY_MODAL, Due, DueDirection, DueGiven, DuePayment, DueStatus, REPORT_DUES, dueId } from "./dues-api"

const th = "px-3 py-2.5 text-right text-sm font-medium text-muted-foreground whitespace-nowrap first:text-left"
const td = "px-3 py-2.5 text-right text-sm tabular-nums whitespace-nowrap first:text-left"
const select = "h-9 rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
const STATUSES: DueStatus[] = ["unpaid", "partial", "paid", "deducted"]
const TONE: Record<DueStatus, string> = {
    paid: "border-green-600/40 text-green-600",
    deducted: "border-sky-500/40 text-sky-600",
    partial: "border-amber-500/40 text-amber-600",
    unpaid: "border-destructive/40 text-destructive",
}
const INLINE = /\.(pdf|jpe?g|png|webp)$/i

const FileButton = ({ payment }: { payment: DuePayment }) => {
    const { t } = useTranslation()
    const url = `${DUE_PAYMENTS}/${payment.id}/file`
    const { scope } = useTenantRequest(url)
    const open = async () => {
        const inline = INLINE.test(payment.file_name)
        const tab = inline ? window.open("", "_blank") : null
        try {
            const res = await axiosInstance.get(`/${url}/`, { ...withReadTenant(scope), responseType: "blob" })
            const href = URL.createObjectURL(res.data)
            if (tab) tab.location.href = href
            else {
                const a = document.createElement("a")
                a.href = href
                a.download = payment.file_name
                a.click()
            }
            setTimeout(() => URL.revokeObjectURL(href), 60_000)
        } catch (e) {
            tab?.close()
            onApiError(t("messages.error"))(e)
        }
    }
    return (
        <button type="button" className="inline-flex max-w-56 items-center gap-1 text-primary hover:underline" onClick={open}>
            <Paperclip className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{payment.file_name}</span>
        </button>
    )
}

type PaymentsProps = { due: Due; editable: boolean; onDelete: (p: DuePayment) => void }

const Payments = ({ due, editable, onDelete }: PaymentsProps) => {
    const { t } = useTranslation()
    const empty = !due.payments.length && !due.auto.length
    return (
        <div className="flex flex-col divide-y">
            {empty && <p className="py-1.5 text-left text-xs text-muted-foreground">{t("fin_report.dues.no_payments")}</p>}
            {due.auto.map((a, i) => (
                <div key={`auto-${i}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-1.5 text-xs">
                    <span className="tabular-nums text-muted-foreground">{format(new Date(a.date), "dd.MM.yyyy")}</span>
                    <span className="font-medium tabular-nums">{amountText(a.amount)}</span>
                    <span>{t(`fin_report.dues.${a.source}`)}</span>
                    {a.label && <span className="text-muted-foreground">{a.label}</span>}
                    <span className="text-muted-foreground">{t("fin_report.dues.auto")}</span>
                </div>
            ))}
            {due.payments.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-1.5 text-xs">
                    <span className="tabular-nums text-muted-foreground">{format(new Date(p.date), "dd.MM.yyyy")}</span>
                    <span className="font-medium tabular-nums">{amountText(p.amount)}</span>
                    {p.transaction && (
                        <span>
                            {t("fin_report.dues.source_kassa")}: {p.transaction_label}
                        </span>
                    )}
                    {p.link && (
                        <a
                            href={p.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex max-w-56 items-center gap-1 text-primary hover:underline"
                        >
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">{p.link}</span>
                        </a>
                    )}
                    {p.file_name && <FileButton payment={p} />}
                    {p.comment && <span className="text-muted-foreground">{p.comment}</span>}
                    {p.created_by_name && <span className="text-muted-foreground">{p.created_by_name}</span>}
                    {editable && (
                        <button
                            type="button"
                            aria-label={t("actions.delete")}
                            className="ml-auto text-muted-foreground hover:text-destructive"
                            onClick={() => onDelete(p)}
                        >
                            <Trash2 className="h-3.5 w-3.5" />
                        </button>
                    )}
                </div>
            ))}
        </div>
    )
}

export type NetGroup = { id: number; name: string; plus: number; minus: { key: string; amount: number }[]; total: number }

const NET_KEYS = ["dividend", "rent"]

export const netGroups = (rows: Due[], given: DueGiven[]): NetGroup[] => {
    const ids = [...new Set(rows.filter((r) => r.direction === "receive" && r.kontragent).map((r) => r.kontragent as number))]
    return ids.flatMap((id) => {
        const own = rows.filter((r) => r.kontragent === id)
        const left = (f: (r: Due) => boolean) => own.filter(f).reduce((s, r) => s + Math.max(num(r.left), 0), 0)
        const pay = (r: Due) => r.direction === "pay"
        const minus = [
            ...NET_KEYS.map((key) => ({ key, amount: left((r) => pay(r) && r.key === key) })),
            { key: "other", amount: left((r) => pay(r) && !NET_KEYS.includes(r.key)) },
            { key: "given", amount: num(given.find((g) => g.kontragent === id)?.amount ?? "0") },
        ].filter((m) => m.amount > 0)
        const plus = left((r) => r.direction === "receive")
        if (!minus.length) return []
        return [{ id, name: own[0]?.kontragent_name ?? "", plus, minus, total: plus - minus.reduce((s, m) => s + m.amount, 0) }]
    })
}

type TableProps = {
    direction: DueDirection
    rows: Due[]
    withMonth: boolean
    editable: boolean
    onPay: (d: Due) => void
    onDelete: (p: DuePayment) => void
    net?: NetGroup[]
}

export const DuesTable = ({ direction, rows, withMonth, editable, onPay, onDelete, net = [] }: TableProps) => {
    const { t } = useTranslation()
    const label = useMonthLabel()
    const [open, setOpen] = useState<string | null>(null)
    const sum = (k: "amount" | "paid" | "deducted") => rows.reduce((s, r) => s + num(r[k]), 0)
    const left = rows.reduce((s, r) => s + Math.max(num(r.left), 0), 0)
    const split = rows.some((r) => r.parts)
    const part = (r: Due, p: "cash" | "bank", k: "amount" | "paid" | "left") => num(r.parts?.[p][k] ?? "0")
    const show = (v: number) => (v > 0 ? amountText(v) : "—")
    const partSum = (p: "cash" | "bank", k: "amount" | "paid" | "left") => rows.reduce((s, r) => s + Math.max(part(r, p, k), 0), 0)
    const order = (k: string) => (k === "left" ? (["bank", "cash"] as const) : (["cash", "bank"] as const))
    const partHead = (k: string) =>
        order(k).map((p) => (
            <th key={p} className={th}>
                {t(`fin_report.dues.${k}`)}: {t(`fin_report.dues.part_${p}`)}
            </th>
        ))
    const partCells = (r: Due, k: "amount" | "paid" | "left") =>
        r.parts ?
            order(k).map((p) => (
                <td key={p} className={td}>
                    {show(part(r, p, k))}
                </td>
            ))
        :   <td colSpan={2} className={td}>
                {k === "paid" ? show(num(r.paid)) : "—"}
            </td>
    const partTotals = (k: "amount" | "paid" | "left") =>
        order(k).map((p) => (
            <td key={p} className={cn(td, "font-semibold")}>
                {show(partSum(p, k))}
            </td>
        ))
    const cols = (withMonth ? 8 : 7) + (split ? 5 : 0)
    const beforeLeft = (withMonth ? 5 : 4) + (split ? 3 : 0)
    return (
        <Card className="min-w-0">
            <CardContent className="overflow-x-auto p-0">
                <h2 className="px-3 pb-2 pt-3 text-base font-semibold">{t(`fin_report.dues.${direction}`)}</h2>
                <table className="w-full min-w-[760px]">
                    <thead className="border-y bg-muted/50">
                        <tr>
                            <th className={th}>{t("fin_report.dues.what")}</th>
                            {withMonth && <th className={th}>{t("fin_report.month")}</th>}
                            <th className={th}>{split ? `${t("fin_report.dues.amount")}: ${t("fin_report.dues.part_all")}` : t("fin_report.dues.amount")}</th>
                            {split && partHead("amount")}
                            <th className={th}>{t("fin_report.dues.deducted_sum")}</th>
                            {split ? partHead("paid_sum") : <th className={th}>{t("fin_report.dues.paid_sum")}</th>}
                            <th className={th}>{split ? `${t("fin_report.dues.left")}: ${t("fin_report.dues.part_all")}` : t("fin_report.dues.left")}</th>
                            {split && partHead("left")}
                            <th className={th}>{t("fin_report.dues.status")}</th>
                            <th className={th} />
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {rows.map((r) => {
                            const id = dueId(r)
                            return (
                                <Fragment key={id}>
                                    <tr
                                        className={cn("cursor-pointer transition-colors hover:bg-muted/40", open === id && "bg-muted/20")}
                                        onClick={() => setOpen(open === id ? null : id)}
                                    >
                                        <td className={td}>
                                            <button
                                                type="button"
                                                aria-expanded={open === id}
                                                className="inline-flex items-center gap-1.5 text-left font-medium"
                                            >
                                                <ChevronDown className={cn("h-3.5 w-3.5 shrink-0 transition-transform", open === id && "rotate-180")} />
                                                {t(`fin_report.dues.keys.${r.key}`)}
                                                {r.kontragent_name && (
                                                    <span className="font-normal text-muted-foreground">· {r.kontragent_name}</span>
                                                )}
                                                {r.payments.some((p) => p.file_name || p.link) && (
                                                    <Paperclip className="h-3.5 w-3.5 text-muted-foreground" />
                                                )}
                                            </button>
                                        </td>
                                        {withMonth && <td className={td}>{label(r.month)}</td>}
                                        <td className={td}>{amountText(r.amount)}</td>
                                        {split && partCells(r, "amount")}
                                        <td className={td}>{num(r.deducted) ? amountText(r.deducted) : "—"}</td>
                                        {split ?
                                            partCells(r, "paid")
                                        :   <td className={td}>{num(r.paid) ? amountText(r.paid) : "—"}</td>}
                                        <td className={cn(td, "font-semibold")}>{num(r.left) > 0 ? amountText(r.left) : "—"}</td>
                                        {split && partCells(r, "left")}
                                        <td className={td}>
                                            <Badge variant="outline" className={TONE[r.status]}>
                                                {t(`fin_report.dues.statuses.${r.status}`)}
                                            </Badge>
                                        </td>
                                        <td className={td}>
                                            {editable && num(r.left) > 0 && (
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    className="h-8"
                                                    onClick={(e) => {
                                                        e.stopPropagation()
                                                        onPay(r)
                                                    }}
                                                >
                                                    <Plus className="h-3.5 w-3.5" />
                                                    {t("fin_report.dues.add")}
                                                </Button>
                                            )}
                                        </td>
                                    </tr>
                                    {open === id && (
                                        <tr className="bg-muted/20">
                                            <td colSpan={cols} className="px-9 py-2">
                                                <Payments due={r} editable={editable} onDelete={onDelete} />
                                            </td>
                                        </tr>
                                    )}
                                </Fragment>
                            )
                        })}
                        {!rows.length && (
                            <tr>
                                <td colSpan={cols} className="p-6 text-center text-sm text-muted-foreground">
                                    {t("fin_report.dues.empty")}
                                </td>
                            </tr>
                        )}
                    </tbody>
                    {!!rows.length && (
                        <tfoot className="border-t bg-muted/50">
                            <tr>
                                <td className={cn(td, "font-semibold")} colSpan={withMonth ? 2 : 1}>
                                    {t("investor_hisob.total")}
                                </td>
                                <td className={cn(td, "font-semibold")}>{amountText(sum("amount"))}</td>
                                {split && partTotals("amount")}
                                <td className={cn(td, "font-semibold")}>{sum("deducted") ? amountText(sum("deducted")) : "—"}</td>
                                {split ?
                                    partTotals("paid")
                                :   <td className={cn(td, "font-semibold")}>{sum("paid") ? amountText(sum("paid")) : "—"}</td>}
                                <td className={cn(td, "font-semibold")}>{left ? amountText(left) : "—"}</td>
                                {split && partTotals("left")}
                                <td colSpan={2} />
                            </tr>
                            {net.map((g) => (
                                <Fragment key={g.id}>
                                    {g.minus.map((m) => (
                                        <tr key={m.key}>
                                            <td className={cn(td, "text-muted-foreground")} colSpan={beforeLeft}>
                                                {t(`fin_report.dues.net.${m.key}`)} · {g.name}
                                            </td>
                                            <td className={cn(td, "text-destructive")}>−{amountText(m.amount)}</td>
                                            <td colSpan={cols - beforeLeft - 1} />
                                        </tr>
                                    ))}
                                    <tr className="border-t">
                                        <td className={cn(td, "font-semibold")} colSpan={beforeLeft}>
                                            {t(`fin_report.dues.net.${g.total < 0 ? "total_we" : "total_they"}`, { name: g.name })}
                                        </td>
                                        <td className={cn(td, "font-semibold", g.total < 0 ? "text-destructive" : "text-green-600")}>
                                            {g.total < 0 ? "−" : "+"}
                                            {amountText(Math.abs(g.total))}
                                        </td>
                                        <td colSpan={cols - beforeLeft - 1} />
                                    </tr>
                                </Fragment>
                            ))}
                        </tfoot>
                    )}
                </table>
            </CardContent>
        </Card>
    )
}

export const DuesList = ({ report }: { report?: number }) => {
    const { t } = useTranslation()
    const label = useMonthLabel()
    const qc = useQueryClient()
    const editable = useHasAction("fin_report_control")
    const { data = [], isLoading } = useGet<Due[]>(REPORT_DUES, { params: report ? { report } : undefined })
    const { data: given = [] } = useGet<DueGiven[]>(DUE_GIVEN, { enabled: !report })
    const [month, setMonth] = useState("all")
    const [status, setStatus] = useState<DueStatus | "all">("all")
    const [due, setDue] = useState<Due | null>(null)
    const [payment, setPayment] = useState<DuePayment | null>(null)
    const { openModal: openPay } = useModal(DUE_PAY_MODAL)
    const { openModal: openDelete } = useModal(DUE_DELETE_MODAL)
    const months = [...new Set(data.map((d) => d.month))].sort().reverse()
    const rows = data.filter((d) => (month === "all" || d.month === month) && (status === "all" || d.status === status))

    if (isLoading) return <p className="text-sm text-muted-foreground">{t("fin_report.loading")}</p>
    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-2">
                {!report && (
                    <select aria-label={t("fin_report.month")} className={select} value={month} onChange={(e) => setMonth(e.target.value)}>
                        <option value="all">{t("investor_hisob.all_months")}</option>
                        {months.map((m) => (
                            <option key={m} value={m}>
                                {label(m)}
                            </option>
                        ))}
                    </select>
                )}
                <select
                    aria-label={t("fin_report.dues.status")}
                    className={select}
                    value={status}
                    onChange={(e) => setStatus(e.target.value as DueStatus | "all")}
                >
                    <option value="all">{t("fin_report.dues.all_statuses")}</option>
                    {STATUSES.map((s) => (
                        <option key={s} value={s}>
                            {t(`fin_report.dues.statuses.${s}`)}
                        </option>
                    ))}
                </select>
            </div>
            {(["pay", "receive"] as const).map((dir) => (
                <DuesTable
                    key={dir}
                    direction={dir}
                    rows={rows.filter((r) => r.direction === dir)}
                    withMonth={!report}
                    editable={editable}
                    net={dir === "receive" && status === "all" ? netGroups(rows, report || month !== "all" ? [] : given) : []}
                    onPay={(d) => {
                        setDue(d)
                        openPay()
                    }}
                    onDelete={(p) => {
                        setPayment(p)
                        openDelete()
                    }}
                />
            ))}
            <Modal
                modalKey={DUE_PAY_MODAL}
                size="max-w-md"
                title={due ? [t(`fin_report.dues.keys.${due.key}`), due.kontragent_name, label(due.month)].filter(Boolean).join(" · ") : ""}
            >
                {due && <DuePaymentForm key={dueId(due)} due={due} />}
            </Modal>
            <DeleteModal
                path={DUE_PAYMENTS}
                id={payment?.id}
                name={payment ? `${format(new Date(payment.date), "dd.MM.yyyy")} · ${amountText(payment.amount)}` : ""}
                modalKey={DUE_DELETE_MODAL}
                disableRefetch
                onSuccessAction={() => qc.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith("kontragent") })}
            />
        </div>
    )
}
