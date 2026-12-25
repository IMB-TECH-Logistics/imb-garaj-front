import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { DatePicker } from "@/components/ui/datepicker"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useHasAction } from "@/constants/useUser"
import { useGet } from "@/hooks/useGet"
import { cn } from "@/lib/utils"
import { useMonthLabel } from "@/pages/home/investor-hisob/view"
import { Asset, INVESTOR_ASSETS } from "@/pages/home/investor-ulush/api"
import { amountText, som, useKontragents } from "@/pages/home/kontragent/api"
import { Link, useNavigate, useParams } from "@tanstack/react-router"
import { format } from "date-fns"
import { ArrowLeft, FileText, Lock, LockOpen, Pencil, Plus, Trash2 } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { useDelete } from "@/hooks/useDelete"
import { usePatch } from "@/hooks/usePatch"
import { usePost } from "@/hooks/usePost"
import { LEASING, LEASING_PATH, useContract, useContracts, useLeasingOptions, useRate } from "./api"
import { cash, Currency, LeasePayment } from "./calc"
import { ContractForm } from "./contract-form"
import { dmy, vehicleKey } from "./contracts-table"
import { busyVehicles, toVehicle } from "./index"
import { Field, inputText, money, MoneyInput, PaidBar, Stat, StatusBadge, useKindLabel } from "./parts"

const th = "px-3 py-2.5 text-right text-sm font-medium text-muted-foreground whitespace-nowrap"
const td = "px-3 py-2.5 text-right text-sm tabular-nums whitespace-nowrap"
const left = "text-left"

type PaymentBody = { date: string; amount: string; comment: string; rate?: string }
type PaymentDialogProps = {
    open: boolean
    onOpenChange: (o: boolean) => void
    currency: Currency
    suggested: number
    initial?: LeasePayment
    saving: boolean
    onSave: (body: PaymentBody) => void
}

const PaymentDialog = ({ open, onOpenChange, currency, suggested, initial, saving, onSave }: PaymentDialogProps) => {
    const { t } = useTranslation()
    const isUsd = currency === "USD"
    const [date, setDate] = useState(initial?.date ?? format(new Date(), "yyyy-MM-dd"))
    const [amount, setAmount] = useState(() => (initial ? inputText(initial.amount) : suggested ? inputText(suggested) : ""))
    const [comment, setComment] = useState(initial?.comment ?? "")
    const [typed, setTyped] = useState<string | null>(initial?.rate ? inputText(initial.rate) : null)
    const bank = useRate(date, isUsd)
    const rate = typed ?? (bank.rate ? inputText(bank.rate) : "")
    const sum = money(amount) * money(rate)
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {initial ? t("leasing.edit_payment", { defaultValue: "To'lovni tahrirlash" }) : t("leasing.add_payment", { defaultValue: "To'lov kiritish" })}
                    </DialogTitle>
                </DialogHeader>
                <div className="flex flex-col gap-3">
                    <Field label={t("office_fund.date", { defaultValue: "Sana" })}>
                        <DatePicker
                            fullWidth
                            date={new Date(date)}
                            setDate={(d: Date | undefined) => {
                                if (!d) return
                                setDate(format(d, "yyyy-MM-dd"))
                                setTyped(null)
                            }}
                        />
                    </Field>
                    <Field label={isUsd ? t("leasing.amount_usd", { defaultValue: "Summa (dollar)" }) : t("office_fund.amount", { defaultValue: "Summa" })} hint={suggested ? t("leasing.suggested", { defaultValue: "Navbatdagi to'lov: {{sum}}", sum: cash(suggested, currency) }) : undefined}>
                        <MoneyInput autoFocus decimal={isUsd} value={amount} onChange={setAmount} />
                    </Field>
                    {isUsd && (
                        <Field
                            label={t("leasing.rate", { defaultValue: "Kurs (1 dollar necha so'm)" })}
                            hint={
                                bank.failed ? t("leasing.rate_failed", { defaultValue: "Markaziy bank kursi olinmadi, qo'lda kiriting" })
                                : bank.rate ? t("leasing.rate_bank", { defaultValue: "Shu kundagi Markaziy bank kursi: {{rate}}", rate: inputText(bank.rate) })
                                : undefined
                            }
                        >
                            <MoneyInput decimal value={rate} onChange={setTyped} />
                        </Field>
                    )}
                    {isUsd && sum > 0 && (
                        <p className="rounded-md bg-muted/50 px-3 py-2 text-sm">
                            {t("leasing.in_uzs", { defaultValue: "So'mda" })}: <b className="tabular-nums">{amountText(sum)}</b>
                        </p>
                    )}
                    <Field label={t("office_fund.comment", { defaultValue: "Izoh" })}>
                        <Input fullWidth value={comment} onChange={(e) => setComment(e.target.value)} />
                    </Field>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        {t("actions.cancel")}
                    </Button>
                    <Button
                        disabled={money(amount) <= 0 || (isUsd && money(rate) <= 0)}
                        loading={saving}
                        onClick={() => onSave({ date, amount: String(money(amount)), comment: comment.trim(), ...(isUsd ? { rate: String(money(rate)) } : {}) })}
                    >
                        {t("actions.save")}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

const LeasingDetailPage = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const label = useMonthLabel()
    const kind = useKindLabel()
    const editable = useHasAction("investor_control")
    const { id } = useParams({ strict: false }) as { id: string }
    const { contract: c, isLoading } = useContract(Number(id))
    const { contracts: all } = useContracts()
    const options = useLeasingOptions()
    const { mutate: post, isPending: adding } = usePost(useLeasingOptions({ onSuccess: () => setPaying(false) }))
    const { mutate: patchP, isPending: updating } = usePatch(useLeasingOptions({ onSuccess: () => setEditPay(null) }))
    const today = useRate(format(new Date(), "yyyy-MM-dd"), c?.currency === "USD")
    const { mutate: patch } = usePatch(options)
    const { mutate: remove } = useDelete(useLeasingOptions({ onSuccess: () => navigate({ to: LEASING_PATH }) }))
    const { mutate: removeP } = useDelete(options)
    const { refetch: fetchFile, isFetching: fileLoading } = useGet<Blob>(`${LEASING}/${id}/file`, { enabled: false, config: { responseType: "blob" } })
    const openFile = async () => {
        const { data } = await fetchFile()
        if (data) window.open(URL.createObjectURL(data), "_blank")
    }
    const setClosed = (closed: boolean) => patch(`${LEASING}/${id}`, { closed })
    const { data: investors = [] } = useKontragents("investor")
    const { data: assets = [] } = useGet<Asset[]>(INVESTOR_ASSETS, { params: { month: format(new Date(), "yyyy-MM") } })
    const [paying, setPaying] = useState(false)
    const [editPay, setEditPay] = useState<LeasePayment | null>(null)
    const [editing, setEditing] = useState(false)
    const [confirm, setConfirm] = useState<"delete" | "close" | null>(null)

    if (!c) {
        return (
            <div className="flex flex-col items-start gap-3">
                <Link to={LEASING_PATH} className={buttonVariants({ variant: "ghost", size: "sm" })}>
                    <ArrowLeft className="mr-1 h-4 w-4" />
                    {t("actions.back")}
                </Link>
                {!isLoading && <p className="text-muted-foreground">{t("leasing.not_found", { defaultValue: "Shartnoma topilmadi" })}</p>}
            </div>
        )
    }

    const investor = investors.find((i) => i.id === c.kontragent)
    const rows = c.schedule ?? []
    const payments = c.payments ?? []
    const s = c.summary
    const isUsd = c.currency === "USD"
    const planned = c.plan.length > 0
    const val = (v: number) => cash(v, c.currency)
    const total = (k: "principal" | "interest") => val(rows.reduce((x, r) => x + (r[k] ?? 0), 0))
    const nextDue = rows.find((r) => r.status !== "paid")

    return (
        <div className="flex min-w-0 flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <Link to={LEASING_PATH} className={buttonVariants({ variant: "ghost", size: "icon" })} aria-label={t("actions.back")}>
                        <ArrowLeft className="h-4 w-4" />
                    </Link>
                    <div>
                        <h1 className="flex items-center gap-2 text-xl font-semibold">
                            {c.number}
                            {c.closed && (
                                <Badge variant="secondary" className="font-normal">
                                    {t("leasing.closed", { defaultValue: "Yopilgan" })}
                                </Badge>
                            )}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {investor?.name ?? "—"} · {c.company || "—"} · {dmy(c.signed_date)}
                        </p>
                    </div>
                </div>
                {editable && (
                    <div className="flex flex-wrap gap-2">
                        {!c.closed && (
                            <Button size="sm" onClick={() => setPaying(true)}>
                                <Plus className="mr-1 h-4 w-4" />
                                {t("leasing.add_payment", { defaultValue: "To'lov kiritish" })}
                            </Button>
                        )}
                        <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
                            <Pencil className="mr-1 h-4 w-4" />
                            {t("actions.edit")}
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => (c.closed ? setClosed(false) : setConfirm("close"))}>
                            {c.closed ? <LockOpen className="mr-1 h-4 w-4" /> : <Lock className="mr-1 h-4 w-4" />}
                            {c.closed ? t("leasing.reopen", { defaultValue: "Qayta ochish" }) : t("leasing.close", { defaultValue: "Shartnomani yopish" })}
                        </Button>
                        <Button size="icon" variant="ghost" className="h-9 w-9 text-muted-foreground hover:text-destructive" aria-label={t("actions.delete")} onClick={() => setConfirm("delete")}>
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    </div>
                )}
            </div>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                <Stat label={t("leasing.total_short", { defaultValue: "Umumiy summa" })} value={val(s.total)} sub={c.agreed.length ? t("leasing.on_paper", { defaultValue: "shartnomada {{sum}}", sum: val(s.paper_total) }) : undefined} />
                <Stat label={t("leasing.paid", { defaultValue: "To'langan" })} value={val(s.paid)} tone="text-green-600" sub={`${Math.round(s.progress * 100)}%${isUsd && s.paid_uzs ? ` · ${som(s.paid_uzs)}` : ""}`} />
                <Stat label={t("leasing.remaining", { defaultValue: "Qolgan" })} value={val(s.remaining)} sub={t("leasing.months_left", { defaultValue: "{{n}} oy qoldi", n: s.months_left })} />
                <Stat
                    label={t("leasing.overdue", { defaultValue: "Kechikkan" })}
                    value={val(s.overdue)}
                    sub={s.overdue_count ? t("leasing.overdue_rows", { defaultValue: "{{n}} ta to'lov", n: s.overdue_count }) : undefined}
                    tone={s.overdue > 0 ? "text-destructive" : undefined}
                />
                <Stat
                    label={t("leasing.next", { defaultValue: "Keyingi to'lov" })}
                    value={s.next ? val(s.next.amount) : "—"}
                    sub={s.next ? `${dmy(s.next.due_date)}${isUsd && today.rate ? ` · ≈ ${som(s.next.amount * today.rate)}` : ""}` : undefined}
                />
            </div>
            <PaidBar value={s.progress} className="h-2" />

            <Card>
                <CardContent className="grid grid-cols-1 gap-4 p-4 text-sm sm:grid-cols-2 lg:grid-cols-5">
                    <div>
                        <p className="text-muted-foreground">{t("leasing.vehicles", { defaultValue: "Mashina" })}</p>
                        {c.vehicles.map((v) => (
                            <p key={vehicleKey(v)} className="font-medium">
                                {v.plate} <span className="font-normal text-muted-foreground">{kind(v.kind)}{v.model ? ` · ${v.model}` : ""}</span>
                            </p>
                        ))}
                    </div>
                    <div>
                        <p className="text-muted-foreground">{t("leasing.terms", { defaultValue: "Shartlar" })}</p>
                        <p>
                            {planned ? t("leasing.principal", { defaultValue: "Asosiy qarz" }) : t("leasing.down", { defaultValue: "Boshlang'ich to'lov" })}:{" "}
                            <b>{planned ? total("principal") : val(c.down_payment)}</b>
                        </p>
                        <p>
                            {planned ? t("leasing.interest", { defaultValue: "Lizing foizi" }) : t("leasing.monthly", { defaultValue: "Oylik to'lov" })}:{" "}
                            <b>{planned ? total("interest") : val(c.monthly)}</b>
                        </p>
                    </div>
                    <div>
                        <p className="text-muted-foreground">{t("leasing.agreed_title", { defaultValue: "Investor haqiqatda to'laydi" })}</p>
                        {c.agreed.length === 0 && <p>{t("leasing.agreed_none", { defaultValue: "kiritilmagan" })}</p>}
                        {c.agreed.map((a) => (
                            <p key={a.month}>
                                <b>{val(Number(a.amount))}</b> {t("leasing.agreed_since", { defaultValue: "{{m}} dan", m: a.month.split("-").reverse().join(".") })}
                            </p>
                        ))}
                        {c.payer_name && <p className="text-muted-foreground">{t("leasing.payer_is", { defaultValue: "To'laydi: {{name}}", name: c.payer_name })}</p>}
                    </div>
                    <div>
                        <p className="text-muted-foreground">{t("leasing.period", { defaultValue: "Muddat" })}</p>
                        <p>
                            {label(c.start_month)} → {label(rows[rows.length - 1]?.due_date.slice(0, 7) ?? c.start_month)}
                        </p>
                        <p>
                            {planned ?
                                t("leasing.overdue_rows", { defaultValue: "{{n}} ta to'lov", n: rows.length })
                            :   t("leasing.months_pay_day", { defaultValue: "{{n}} oy · har oyning {{d}}-sanasi", n: c.months, d: c.pay_day })}
                        </p>
                    </div>
                    <div>
                        <p className="text-muted-foreground">{t("leasing.file", { defaultValue: "Shartnoma fayli" })}</p>
                        {c.has_file ?
                            <button type="button" disabled={fileLoading} onClick={openFile} className="flex items-center gap-1.5 text-left font-medium text-primary hover:underline disabled:opacity-60">
                                <FileText className="h-4 w-4 shrink-0" />
                                <span className="break-all">{c.file_name || t("leasing.file", { defaultValue: "Shartnoma fayli" })}</span>
                            </button>
                        :   <p>—</p>}
                        {c.comment && <p className="mt-1 text-muted-foreground">{c.comment}</p>}
                    </div>
                </CardContent>
            </Card>

            <Tabs defaultValue="schedule" className="flex flex-col gap-3">
                <TabsList className="w-fit">
                    <TabsTrigger value="schedule">
                        {t("leasing.schedule", { defaultValue: "To'lov jadvali" })} ({rows.length})
                    </TabsTrigger>
                    <TabsTrigger value="payments">
                        {t("leasing.payments", { defaultValue: "To'lovlar" })} ({payments.length})
                    </TabsTrigger>
                </TabsList>
                <TabsContent value="schedule" className="mt-0">
                    <Card className="min-w-0">
                        <CardContent className="overflow-x-auto p-0">
                            <table className="w-full min-w-[760px]">
                                <thead className="border-b bg-muted/50">
                                    <tr>
                                        <th className={cn(th, left, "w-12")}>№</th>
                                        <th className={cn(th, left)}>{t("leasing.period_row", { defaultValue: "Davr" })}</th>
                                        <th className={th}>{t("leasing.due_date", { defaultValue: "To'lov sanasi" })}</th>
                                        {planned && <th className={th}>{t("leasing.principal", { defaultValue: "Asosiy qarz" })}</th>}
                                        {planned && <th className={th}>{t("leasing.interest", { defaultValue: "Lizing foizi" })}</th>}
                                        <th className={th}>{t("leasing.paper_short", { defaultValue: "Shartnoma" })}</th>
                                        <th className={th}>{t("leasing.agreed_short", { defaultValue: "Kelishilgan" })}</th>
                                        <th className={th}>{t("leasing.paid", { defaultValue: "To'langan" })}</th>
                                        <th className={th}>{t("leasing.left_row", { defaultValue: "Qoldiq" })}</th>
                                        <th className={cn(th, left)}>{t("leasing.state", { defaultValue: "Holat" })}</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {rows.map((r) => (
                                        <tr key={r.n} className={cn(r === nextDue && !c.closed && "bg-primary/5", r.status === "overdue" && "bg-destructive/5")}>
                                            <td className={cn(td, left, "text-muted-foreground")}>{r.n || "—"}</td>
                                            <td className={cn(td, left)}>
                                                {r.label === "down" ? t("leasing.down", { defaultValue: "Boshlang'ich to'lov" }) : label(r.due_date.slice(0, 7))}
                                            </td>
                                            <td className={td}>{dmy(r.due_date)}</td>
                                            {planned && <td className={cn(td, "text-muted-foreground")}>{val(r.principal ?? 0)}</td>}
                                            {planned && <td className={cn(td, "text-muted-foreground")}>{val(r.interest ?? 0)}</td>}
                                            <td className={td}>{val(r.amount)}</td>
                                            <td className={cn(td, "font-semibold")}>{r.agreed === null ? "—" : val(r.agreed)}</td>
                                            <td className={cn(td, r.paid > 0 && "text-green-600")}>{r.paid ? val(r.paid) : "—"}</td>
                                            <td className={cn(td, "font-medium")}>{r.due - r.paid >= 0.005 ? val(r.due - r.paid) : "—"}</td>
                                            <td className={cn(td, left)}>
                                                <StatusBadge status={r.status} />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                                <tfoot className="border-t bg-muted/50">
                                    <tr>
                                        <td className={cn(td, left, "font-semibold")} colSpan={planned ? 5 : 3}>
                                            {t("investor_hisob.total")}
                                        </td>
                                        <td className={cn(td, "font-semibold")}>{val(s.paper_total)}</td>
                                        <td className={cn(td, "font-semibold")}>{c.agreed.length ? val(rows.reduce((x, r) => x + (r.agreed ?? 0), 0)) : "—"}</td>
                                        <td className={cn(td, "font-semibold text-green-600")}>{val(s.paid)}</td>
                                        <td className={cn(td, "font-semibold")}>{val(s.remaining)}</td>
                                        <td />
                                    </tr>
                                </tfoot>
                            </table>
                        </CardContent>
                    </Card>
                </TabsContent>
                <TabsContent value="payments" className="mt-0">
                    <Card className="min-w-0">
                        <CardContent className="overflow-x-auto p-0">
                            <table className="w-full min-w-[520px]">
                                <thead className="border-b bg-muted/50">
                                    <tr>
                                        <th className={cn(th, left)}>{t("office_fund.date", { defaultValue: "Sana" })}</th>
                                        <th className={th}>{t("office_fund.amount", { defaultValue: "Summa" })}</th>
                                        {isUsd && <th className={th}>{t("leasing.rate_short", { defaultValue: "Kurs" })}</th>}
                                        {isUsd && <th className={th}>{t("leasing.in_uzs", { defaultValue: "So'mda" })}</th>}
                                        <th className={cn(th, left)}>{t("office_fund.comment", { defaultValue: "Izoh" })}</th>
                                        <th className="w-20" />
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {[...payments].reverse().map((p) => (
                                        <tr key={p.id}>
                                            <td className={cn(td, left)}>{dmy(p.date)}</td>
                                            <td className={cn(td, "font-medium")}>{val(p.amount)}</td>
                                            {isUsd && <td className={td}>{p.rate ? inputText(p.rate) : "—"}</td>}
                                            {isUsd && <td className={td}>{p.amount_uzs ? amountText(p.amount_uzs) : "—"}</td>}
                                            <td className={cn(td, left, "whitespace-normal text-muted-foreground")}>{p.comment || "—"}</td>
                                            <td className={td}>
                                                {p.entry !== null && (
                                                    <span className="text-xs text-muted-foreground">{p.paid_by || t("leasing.from_kassa", { defaultValue: "kassadan" })}</span>
                                                )}
                                                {editable && p.entry === null && (
                                                    <button
                                                        type="button"
                                                        aria-label={t("actions.edit")}
                                                        className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                                                        onClick={() => setEditPay(p)}
                                                    >
                                                        <Pencil className="h-4 w-4" />
                                                    </button>
                                                )}
                                                {editable && p.entry === null && (
                                                    <button
                                                        type="button"
                                                        aria-label={t("actions.delete")}
                                                        className="rounded p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                                        onClick={() => removeP(`${LEASING}/payments/${p.id}`)}
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                    {payments.length === 0 && (
                                        <tr>
                                            <td colSpan={isUsd ? 6 : 4} className={cn(td, "py-8 text-center text-muted-foreground")}>
                                                {t("leasing.no_payments", { defaultValue: "Hali to'lov kiritilmagan" })}
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>

            {paying && (
                <PaymentDialog
                    open
                    onOpenChange={setPaying}
                    currency={c.currency}
                    suggested={nextDue ? nextDue.due - nextDue.paid : 0}
                    saving={adding}
                    onSave={(body) => post(`${LEASING}/${c.id}/payments`, body)}
                />
            )}
            {editPay && (
                <PaymentDialog
                    key={editPay.id}
                    open
                    onOpenChange={(o) => !o && setEditPay(null)}
                    currency={c.currency}
                    suggested={0}
                    initial={editPay}
                    saving={updating}
                    onSave={(body) => patchP(`${LEASING}/payments/${editPay.id}`, body)}
                />
            )}
            {editing && investor && (
                <ContractForm
                    open
                    onOpenChange={setEditing}
                    investor={investor}
                    vehicles={assets.filter((a) => a.kontragent === c.kontragent).map(toVehicle)}
                    busy={busyVehicles(all)}
                    initial={c}
                />
            )}
            <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            {confirm === "delete" ?
                                t("leasing.delete_q", { defaultValue: "Shartnoma o'chirilsinmi?" })
                            :   t("leasing.close_q", { defaultValue: "Shartnoma yopilsinmi?" })}
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            {confirm === "delete" ?
                                t("leasing.delete_text", { defaultValue: "Shartnoma, jadval va barcha to'lovlari o'chadi." })
                            :   t("leasing.close_text", {
                                    defaultValue: "Muddatidan oldin to'liq yopilgan yoki bekor qilingan shartnoma. Qolgan to'lovlar kechikkan deb hisoblanmaydi. Qolgan: {{sum}}",
                                    sum: val(s.remaining),
                                })}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>{t("actions.cancel")}</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={() => {
                                if (confirm === "delete") remove(`${LEASING}/${c.id}`)
                                else setClosed(true)
                                setConfirm(null)
                            }}
                        >
                            {confirm === "delete" ? t("actions.delete") : t("leasing.close", { defaultValue: "Shartnomani yopish" })}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}

export default LeasingDetailPage
