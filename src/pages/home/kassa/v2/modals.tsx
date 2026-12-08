import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { cn } from "@/lib/utils"
import { ReactNode, useEffect, useState } from "react"
import { keepPreviousData } from "@tanstack/react-query"
import CloseDateField from "@/pages/home/managers/managers-trips/close-date-field"
import SplitPreview from "@/pages/home/managers/managers-trips/split-preview"
import { toast } from "sonner"
import { displayAmountDraft, parseWholeAmount, sanitizeAmountDraft } from "@/lib/amount-input"
import { useTranslation } from "react-i18next"
import { ClosePreview, fmtDate, KassaTrip, KV2_CATEGORIES, KV2_TRIPS, money, n, Overview, useKassaPost } from "./api"
import { M } from "./modal-keys"
import { onErr } from "./modal-utils"
import { Save } from "./modal-save"
import { subMoney, sumMoneyBy } from "@/lib/money-math"
import { inputCls } from "./income-modals"

export { IncomeModal } from "./income-modals"
export { DeleteIncomeModal, ReverseModal, PayModal, RejectModal } from "./request-action-modals"
export { M } from "./modal-keys"



const Row = ({ label, value, className }: { label: ReactNode; value: ReactNode; className?: string | undefined }) => (
    <div className={cn("flex items-center justify-between gap-3 py-1.5 text-sm", className)}>
        <span>{label}</span>
        <span className="tabular-nums whitespace-nowrap">{value}</span>
    </div>
)

type ExpenseEdit = { raw?: string | undefined; id: number; amount: number; category: number | null; comment: string | null; date: string }

export const CloseTripModal = ({ trip }: { trip: KassaTrip | null }) => {
    const { t } = useTranslation()
    const { closeModal, isOpen } = useModal(M.close)
    const post = useKassaPost(closeModal)
    const [closeDate, setCloseDate] = useState("")
    useEffect(() => { if (!isOpen) setCloseDate("") }, [isOpen])
    const { data: preview } = useGet<ClosePreview>(`${KV2_TRIPS}/${trip?.id}/close-preview`, {
        params: { date: closeDate },
        enabled: isOpen && !!trip,
        options: { staleTime: 0, gcTime: 0, placeholderData: keepPreviousData },
    })
    const { data: categories } = useGet<{ id: number; name: string }[]>(KV2_CATEGORIES, { enabled: isOpen })
    const [expenses, setExpenses] = useState<ExpenseEdit[]>([])

    useEffect(() => {
        if (!isOpen || !preview) return
        setExpenses(preview.expenses.map((e) => ({ id: e.id, amount: n(e.amount), category: e.category, comment: e.comment, date: e.date })))
    }, [isOpen, preview])

    const original = preview ? n(preview.spent) : 0
    const spent = sumMoneyBy(expenses, (e) => Math.abs(e.amount))
    const due = preview ? subMoney(n(preview.due), subMoney(spent, original)) : 0

    if (!trip) return null
    if (!preview) return <p className="text-sm text-muted-foreground">{t("messages.loading")}</p>
    // G-104: oylik ko'rish ruxsati yo'q — oylik qatori yo'q, «oladi/beradi» serverdagi net (= due - oylik) dan
    const hidden = !!preview.salary_hidden
    const salary = hidden ? subMoney(n(preview.due), n(preview.net)) : n(preview.salary_default)
    const net = due - salary
    const returns = net >= 0
    const expBad = (e: ExpenseEdit) => { if (e.raw === undefined) return false; const r = parseWholeAmount(e.raw); return !r.ok && r.reason !== "empty" }
    const expFraction = (e: ExpenseEdit) => { const r = e.raw === undefined ? null : parseWholeAmount(e.raw); return !!r && !r.ok && r.reason === "fraction" }
    const setExp = (id: number, patch: Partial<ExpenseEdit>) => setExpenses((xs) => xs.map((x) => (x.id === id ? { ...x, ...patch } : x)))
    const catOptions = (current: number | null, name?: string | null) => {
        const list = categories ?? []
        return current && !list.some((c) => c.id === current) ? [...list, { id: current, name: name ?? `#${current}` }] : list
    }

    return (
        <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
                e.preventDefault()
                if (expenses.some(expBad)) { toast.error(t("validation.amount_whole")); return }
                post.mutate(`${KV2_TRIPS}/${trip.id}/close`, {
                    expenses: expenses.map((x) => ({ id: x.id, amount: x.amount, category: x.category, comment: x.comment })),
                    ...(closeDate ? { date: closeDate } : {}),
                }, {
                    onSuccess: (res?: { new_trip?: number | string | undefined; status?: string | undefined }) => res?.new_trip ? toast.success(t("trips.finish.closed_new_trip", { id: trip.id, new: res.new_trip })) : toast.success(res?.status === "yopildi" ? t("fin.kv2.close_toast_direct") : t("fin.kv2.close_toast_sent")),
                    onError: onErr,
                })
            }}
        >
            <p className="text-sm text-muted-foreground">{trip.driver_name} · {trip.plate ?? "—"}</p>
            <CloseDateField value={closeDate} onChange={setCloseDate} />
            {closeDate && <SplitPreview tripId={trip.id} date={closeDate} />}

            <div className="rounded-lg border">
                <div className="px-3 py-2 text-sm font-medium border-b">{t("fin.kv2.expenses_check")}</div>
                {expenses.length === 0 && <p className="px-3 py-2 text-sm text-muted-foreground">{t("fin.kv2.no_cash_expense")}</p>}
                {expenses.map((e) => {
                    const src = preview.expenses.find((x) => x.id === e.id)
                    return (
                        <div key={e.id} className="grid grid-cols-[1fr_130px] gap-2 px-3 py-2 border-b last:border-b-0">
                            <select value={e.category ?? ""} onChange={(ev) => setExp(e.id, { category: ev.target.value ? Number(ev.target.value) : null })} className={inputCls}>
                                {e.category == null && <option value="">—</option>}
                                {catOptions(e.category, src?.category_name).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                            <input
                                className={cn(inputCls, "text-right tabular-nums", expBad(e) && "border-destructive")}
                                inputMode="decimal"
                                aria-invalid={expBad(e)}
                                value={e.raw === undefined ? money(e.amount) : displayAmountDraft(e.raw, (d) => money(Number(d)))}
                                onBlur={() => { if (!expBad(e)) setExp(e.id, { raw: undefined }) }}
                                onChange={(ev) => {
                                    // minglik ajratgichlar harfma-harf yozilishi mumkin; kasr saqlashda bloklanadi
                                    const raw = sanitizeAmountDraft(ev.target.value)
                                    const r = parseWholeAmount(raw)
                                    setExp(e.id, { raw, ...(r.ok ? { amount: r.value } : !r.ok && r.reason === "empty" ? { amount: 0 } : {}) })
                                }} />
                            {expBad(e) && <span className="col-span-2 text-xs text-destructive">{t(expFraction(e) ? "validation.amount_whole" : "fin_report.tf.amount_invalid")}</span>}
                            <input className={cn(inputCls, "col-span-2 text-xs h-8")} placeholder={t("form.comment")} value={e.comment ?? ""} onChange={(ev) => setExp(e.id, { comment: ev.target.value || null })} />
                            <span className="col-span-2 text-xs text-muted-foreground -mt-1">{fmtDate(e.date)}</span>
                        </div>
                    )
                })}
            </div>

            <div className="rounded-lg border px-3 py-1 divide-y">
                <div>
                    <Row label={t("fin.kv2.given_from_cash")} value={`+${money(preview.given)}`} />
                    <Row label={t("fin.kv2.earned_from_trips")} value={`+${money(preview.earned)}`} />
                    <Row label={t("fin.kv2.expenses_cash")} value={`-${money(spent)}`} />
                </div>
                <Row label={t("fin.kv2.left_with_driver")} value={`${money(due)} ${t("page.som")}`} />
                {!hidden && <Row label={t("fin.kv2.salary_by_trips")} value={`-${money(salary)}`} />}
                <Row
                    className={cn("font-semibold", returns ? "text-green-600" : "text-destructive")}
                    label={returns ? t("fin.kv2.takes_cap") : t("fin.kv2.gives_cap")}
                    value={`${money(Math.abs(net))} ${t("page.som")}`}
                />
            </div>
            <span className="text-xs text-muted-foreground">{t("fin.kv2.close_final_note")}</span>

            <Save label={due === 0 && salary === 0 ? t("fin.kv2.close_turnover") : t("fin.kv2.close_and_send")} loading={post.isPending} />
        </form>
    )
}

export type { Overview }
