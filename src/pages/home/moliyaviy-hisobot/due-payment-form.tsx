import { FormDatePicker } from "@/components/form/date-picker"
import FormInput from "@/components/form/input"
import { FormNumberInput } from "@/components/form/number-input"
import { Button } from "@/components/ui/button"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { usePost } from "@/hooks/usePost"
import { cn } from "@/lib/utils"
import { amountText, num, onApiError } from "@/pages/home/kontragent/api"
import { useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"
import { Paperclip, X } from "lucide-react"
import { useRef, useState } from "react"
import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { DUE_FILE_ACCEPT, DUE_FILE_MAX, DUE_PAYMENTS, DUE_PAY_MODAL, DUE_TRANSACTIONS, Due, DueTransaction } from "./dues-api"

type Form = { amount: string; date: Date | null; link: string; comment: string }

export const DuePaymentForm = ({ due }: { due: Due }) => {
    const { t } = useTranslation()
    const qc = useQueryClient()
    const { closeModal } = useModal(DUE_PAY_MODAL)
    const [source, setSource] = useState<"external" | "kassa">("external")
    const [tx, setTx] = useState("")
    const [file, setFile] = useState<File | null>(null)
    const fileRef = useRef<HTMLInputElement>(null)
    const form = useForm<Form>({
        defaultValues: { amount: String(Math.max(num(due.left), 0)), date: new Date(), link: "", comment: "" },
    })
    const { data: transactions = [], isLoading } = useGet<DueTransaction[]>(DUE_TRANSACTIONS, {
        params: { report: due.report, direction: due.direction },
        enabled: source === "kassa",
    })
    const { mutate, isPending } = usePost({
        onSuccess: () => {
            toast.success(t("fin_report.dues.saved"))
            qc.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith("kontragent") })
            closeModal()
        },
        onError: onApiError(t("messages.error")),
    })

    const pickTx = (id: string) => {
        setTx(id)
        const row = transactions.find((x) => String(x.id) === id)
        if (!row) return
        form.setValue("amount", String(Math.min(num(row.left), num(due.left))))
        form.setValue("date", new Date(row.created))
    }
    const pickFile = (f?: File) => {
        if (!f) return
        if (f.size > DUE_FILE_MAX) {
            toast.error(t("fin_report.dues.file_size"))
            return
        }
        setFile(f)
    }
    const submit = form.handleSubmit((v) => {
        const fd = new FormData()
        fd.append("report", String(due.report))
        fd.append("key", due.key)
        if (due.kontragent) fd.append("kontragent", String(due.kontragent))
        fd.append("amount", v.amount)
        fd.append("date", format(v.date ?? new Date(), "yyyy-MM-dd"))
        if (v.comment.trim()) fd.append("comment", v.comment.trim())
        if (source === "kassa") {
            if (!tx) {
                toast.error(t("fin_report.dues.pick_tx"))
                return
            }
            fd.append("transaction", tx)
        } else if (v.link.trim()) fd.append("link", v.link.trim())
        if (file) fd.append("file", file)
        mutate(DUE_PAYMENTS, fd)
    })

    return (
        <form className="flex flex-col gap-3 p-1" onSubmit={submit}>
            <p className="text-sm text-muted-foreground">
                {t("fin_report.dues.left")}:{" "}
                <span className="font-semibold text-foreground tabular-nums">{amountText(due.left)}</span>
            </p>
            <div className="grid grid-cols-2 gap-1 rounded-md bg-muted p-1">
                {(["external", "kassa"] as const).map((s) => (
                    <button
                        key={s}
                        type="button"
                        aria-pressed={source === s}
                        className={cn("rounded px-3 py-1.5 text-sm", source === s ? "bg-background font-medium shadow-sm" : "text-muted-foreground")}
                        onClick={() => setSource(s)}
                    >
                        {t(`fin_report.dues.source_${s}`)}
                    </button>
                ))}
            </div>
            {source === "kassa" && (
                <label className="flex flex-col gap-1.5 text-sm font-medium">
                    {t("fin_report.dues.tx")}
                    <select
                        className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                        value={tx}
                        onChange={(e) => pickTx(e.target.value)}
                    >
                        <option value="">
                            {isLoading ?
                                t("fin_report.loading")
                            : transactions.length ?
                                t("fin_report.dues.pick_tx")
                            :   t("fin_report.dues.no_tx")}
                        </option>
                        {transactions.map((x) => (
                            <option key={x.id} value={x.id}>
                                {format(new Date(x.created), "dd.MM.yyyy")} · {t(`fin_report.dues.${x.source}`)} · {amountText(x.left)}
                                {x.label ? ` · ${x.label.slice(0, 70)}` : ""}
                            </option>
                        ))}
                    </select>
                </label>
            )}
            <FormNumberInput control={form.control} name="amount" label={t("fin_report.dues.amount")} required allowNegative={false} decimalScale={2} />
            <FormDatePicker control={form.control} name="date" label={t("fin_report.dues.date")} required />
            {source === "external" && (
                <FormInput methods={form} name="link" label={t("fin_report.dues.link")} placeholder="https://" />
            )}
            <div className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">{t("fin_report.dues.file")}</span>
                <input
                    ref={fileRef}
                    type="file"
                    accept={DUE_FILE_ACCEPT}
                    className="hidden"
                    aria-label={t("fin_report.dues.file")}
                    onChange={(e) => {
                        pickFile(e.target.files?.[0])
                        e.target.value = ""
                    }}
                />
                {file ?
                    <span className="flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm">
                        <span className="min-w-0 truncate">{file.name}</span>
                        <button
                            type="button"
                            aria-label={t("actions.delete")}
                            className="text-muted-foreground hover:text-destructive"
                            onClick={() => setFile(null)}
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </span>
                :   <Button type="button" variant="outline" onClick={() => fileRef.current?.click()}>
                        <Paperclip className="h-4 w-4" />
                        {t("fin_report.dues.file_pick")}
                    </Button>
                }
            </div>
            <FormInput methods={form} name="comment" label={t("fin_report.comment")} maxLength={255} />
            <div className="flex justify-end">
                <Button type="submit" loading={isPending}>
                    {t("actions.save")}
                </Button>
            </div>
        </form>
    )
}
