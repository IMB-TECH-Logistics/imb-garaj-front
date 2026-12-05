import { FormDatePicker } from "@/components/form/date-picker"
import { FormNumberInput } from "@/components/form/number-input"
import { FormTextarea } from "@/components/form/textarea"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useHasAction } from "@/constants/useUser"
import { useDelete } from "@/hooks/useDelete"
import { useGet } from "@/hooks/useGet"
import { usePatch } from "@/hooks/usePatch"
import { usePost } from "@/hooks/usePost"
import { cn } from "@/lib/utils"
import { amountText, num, onApiError } from "@/pages/home/kontragent/api"
import { useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"
import { Minus, Pencil, Plus, Trash2 } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"

export const OFFICE_FUND = "kontragent/office-fund"

type EntryType = "income" | "outcome"
type Entry = { id: number; date: string; type: EntryType; amount: string; comment: string; created_by_name: string | null }
type Totals = { income: string; outcome: string; balance: string }
type Data = { totals: Totals; period: Totals; results: Entry[] }
type FormValues = { date: string | Date; amount: string | number; comment: string }

const th = "px-3 py-2.5 text-left text-sm font-medium text-muted-foreground whitespace-nowrap"
const td = "px-3 py-2.5 text-sm align-top"

const Stat = ({ label, value, tone }: { label: string; value: string | number; tone?: string }) => (
    <Card className="border-none bg-muted/50 shadow-none">
        <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className={cn("text-xl font-bold tabular-nums", tone)}>{amountText(value)}</p>
        </CardContent>
    </Card>
)

const EntryDialog = ({ open, type, entry, onClose }: { open: boolean; type: EntryType; entry: Entry | null; onClose: () => void }) => {
    const { t } = useTranslation()
    const qc = useQueryClient()
    const form = useForm<FormValues>({
        values: entry
            ? { date: entry.date, amount: entry.amount, comment: entry.comment }
            : { date: format(new Date(), "yyyy-MM-dd"), amount: "", comment: "" },
    })
    const done = () => {
        toast.success(t(entry ? "messages.success_edit" : "messages.success_add"))
        qc.invalidateQueries({ queryKey: [OFFICE_FUND] })
        onClose()
    }
    const { mutate: post, isPending: creating } = usePost({ onSuccess: done, onError: onApiError(t("messages.error")) })
    const { mutate: patch, isPending: saving } = usePatch({ onSuccess: done, onError: onApiError(t("messages.error")) })
    const submit = (v: FormValues) => {
        const body = {
            type,
            date: format(new Date(v.date), "yyyy-MM-dd"),
            amount: String(v.amount).replace(",", "."),
            comment: v.comment?.trim() ?? "",
        }
        if (entry) patch(`${OFFICE_FUND}/${entry.id}`, body)
        else post(OFFICE_FUND, body)
    }
    const title = type === "income" ? t("office_fund.income", { defaultValue: "Kirim" }) : t("office_fund.outcome", { defaultValue: "Chiqim" })
    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {title}
                        {entry ? ` — ${t("actions.edit", { defaultValue: "tahrirlash" })}` : ""}
                    </DialogTitle>
                </DialogHeader>
                <form onSubmit={form.handleSubmit(submit)} className="flex flex-col gap-4">
                    <FormDatePicker name="date" label={t("office_fund.date", { defaultValue: "Sana" })} control={form.control} required fullWidth />
                    <FormNumberInput
                        name="amount"
                        label={t("office_fund.amount", { defaultValue: "Summa" })}
                        control={form.control}
                        required
                        decimalScale={2}
                        allowNegative={false}
                    />
                    <FormTextarea name="comment" label={t("office_fund.comment", { defaultValue: "Izoh" })} methods={form} />
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="outline" onClick={onClose}>
                            {t("actions.cancel")}
                        </Button>
                        <Button type="submit" loading={creating || saving}>
                            {t("actions.save")}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    )
}

const OfficeFundPage = () => {
    const { t } = useTranslation()
    const qc = useQueryClient()
    const cashier = useHasAction("kassa_cashier_control")
    const investor = useHasAction("investor_control")
    const editable = cashier || investor
    const [filter, setFilter] = useState<"all" | EntryType>("all")
    const [dialog, setDialog] = useState<{ type: EntryType; entry: Entry | null } | null>(null)
    const [removing, setRemoving] = useState<Entry | null>(null)
    const { data } = useGet<Data>(OFFICE_FUND, { params: filter === "all" ? {} : { type: filter } })
    const { mutate: remove, isPending: deleting } = useDelete({
        onSuccess: () => {
            toast.success(t("messages.success_delete", { defaultValue: "O'chirildi" }))
            qc.invalidateQueries({ queryKey: [OFFICE_FUND] })
            setRemoving(null)
        },
        onError: onApiError(t("messages.error")),
    })
    const rows = data?.results ?? []
    const totals = data?.totals

    return (
        <div className="flex min-w-0 flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-semibold">{t("nav.office_fund", { defaultValue: "Ofis fondi" })}</h1>
                {editable && (
                    <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => setDialog({ type: "income", entry: null })}>
                            <Plus className="h-4 w-4" />
                            {t("office_fund.income", { defaultValue: "Kirim" })}
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setDialog({ type: "outcome", entry: null })}>
                            <Minus className="h-4 w-4" />
                            {t("office_fund.outcome", { defaultValue: "Chiqim" })}
                        </Button>
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Stat label={t("office_fund.balance", { defaultValue: "Qoldiq" })} value={totals?.balance ?? 0} />
                <Stat label={t("office_fund.income_total", { defaultValue: "Jami kirim" })} value={totals?.income ?? 0} tone="text-green-600" />
                <Stat label={t("office_fund.outcome_total", { defaultValue: "Jami chiqim" })} value={totals?.outcome ?? 0} tone="text-destructive" />
            </div>

            <Card className="min-w-0">
                <CardContent className="overflow-x-auto p-0">
                    <div className="p-3">
                        <Tabs value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
                            <TabsList>
                                <TabsTrigger value="all">{t("office_fund.all", { defaultValue: "Hammasi" })}</TabsTrigger>
                                <TabsTrigger value="income">{t("office_fund.income", { defaultValue: "Kirim" })}</TabsTrigger>
                                <TabsTrigger value="outcome">{t("office_fund.outcome", { defaultValue: "Chiqim" })}</TabsTrigger>
                            </TabsList>
                        </Tabs>
                    </div>
                    <table className="w-full min-w-[720px]">
                        <thead className="border-y bg-muted/50">
                            <tr>
                                <th className={th}>{t("office_fund.date", { defaultValue: "Sana" })}</th>
                                <th className={th}>{t("office_fund.type", { defaultValue: "Turi" })}</th>
                                <th className={cn(th, "text-right")}>{t("office_fund.amount", { defaultValue: "Summa" })}</th>
                                <th className={th}>{t("office_fund.comment", { defaultValue: "Izoh" })}</th>
                                <th className={th}>{t("office_fund.author", { defaultValue: "Kiritgan" })}</th>
                                {editable && <th className={th} />}
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {rows.map((r) => (
                                <tr key={r.id}>
                                    <td className={cn(td, "whitespace-nowrap tabular-nums")}>{format(new Date(r.date), "dd.MM.yyyy")}</td>
                                    <td className={td}>
                                        <Badge
                                            variant="outline"
                                            className={r.type === "income" ? "border-green-600/40 text-green-600" : "border-destructive/40 text-destructive"}
                                        >
                                            {t(`office_fund.${r.type}`, { defaultValue: r.type === "income" ? "Kirim" : "Chiqim" })}
                                        </Badge>
                                    </td>
                                    <td className={cn(td, "whitespace-nowrap text-right font-semibold tabular-nums", r.type === "income" ? "text-green-600" : "text-destructive")}>
                                        {r.type === "income" ? "+" : "−"}
                                        {amountText(num(r.amount))}
                                    </td>
                                    <td className={cn(td, "max-w-[360px] whitespace-pre-wrap break-words")}>{r.comment || "—"}</td>
                                    <td className={cn(td, "whitespace-nowrap text-muted-foreground")}>{r.created_by_name || "—"}</td>
                                    {editable && (
                                        <td className={cn(td, "whitespace-nowrap text-right")}>
                                            <Button size="icon" variant="ghost" aria-label={t("actions.edit")} onClick={() => setDialog({ type: r.type, entry: r })}>
                                                <Pencil className="h-4 w-4" />
                                            </Button>
                                            <Button size="icon" variant="ghost" aria-label={t("actions.delete")} onClick={() => setRemoving(r)}>
                                                <Trash2 className="h-4 w-4 text-destructive" />
                                            </Button>
                                        </td>
                                    )}
                                </tr>
                            ))}
                            {!rows.length && (
                                <tr>
                                    <td colSpan={editable ? 6 : 5} className="p-6 text-center text-sm text-muted-foreground">
                                        {t("office_fund.empty", { defaultValue: "Hali yozuv yo'q" })}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </CardContent>
            </Card>

            {dialog && <EntryDialog open type={dialog.type} entry={dialog.entry} onClose={() => setDialog(null)} />}

            <AlertDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            {t("office_fund.delete_confirm", { defaultValue: "Yozuvni o'chirasizmi?" })}
                            {removing ? ` (${amountText(num(removing.amount))})` : ""}
                        </AlertDialogTitle>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>{t("actions.cancel")}</AlertDialogCancel>
                        <AlertDialogAction disabled={deleting} onClick={() => removing && remove(`${OFFICE_FUND}/${removing.id}`)}>
                            {t("actions.delete")}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}

export default OfficeFundPage
