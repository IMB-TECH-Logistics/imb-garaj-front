import Modal from "@/components/custom/modal"
import TableActions from "@/components/custom/table-actions"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { useHasAction } from "@/constants/useUser"
import { useDelete } from "@/hooks/useDelete"
import { useModal } from "@/hooks/useModal"
import { cn } from "@/lib/utils"
import { useMonthLabel } from "@/pages/home/investor-hisob/view"
import { amountText, LedgerRow, num } from "@/pages/home/kontragent/api"
import { EntryEditForm } from "@/pages/home/kontragent/forms"
import { LedgerTable, useLedger } from "@/pages/home/kontragent/ledger-table"
import { format } from "date-fns"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { LedgerDetail } from "./api"
import { balanceTone } from "./cols"
import { useLedgerOptions } from "./dialogs"

const ENTRY_EDIT = "investor-entry-edit"
const th = "px-4 py-2.5 text-left text-sm font-medium text-muted-foreground whitespace-nowrap"
const td = "px-4 py-3 text-sm align-top"

export const History = ({ investor }: { investor: LedgerDetail }) => {
    const { t } = useTranslation()
    const label = useMonthLabel()
    const editable = useHasAction(["investor_control", "kassa_cashier_control"])
    const { data: entries = [] } = useLedger(investor.id)
    const { mutate: remove } = useDelete(useLedgerOptions())
    const { openModal } = useModal(ENTRY_EDIT)
    const [editing, setEditing] = useState<LedgerRow | null>(null)
    const edit = (row: LedgerRow) => {
        setEditing(row)
        openModal()
    }
    const editableRows = new Map(entries.filter((e) => e.editable ?? e.is_manual).map((e) => [e.id, e]))
    const others = entries.filter((e) => e.kind !== "cash")
    const KIND = {
        due: { text: t("investor_ledger.due", { defaultValue: "Ulush hisoblandi" }), cls: "border-primary/40 text-primary" },
        pre: { text: t("investor_ledger.pre_title", { defaultValue: "Ulushga qo'shilguncha" }), cls: "border-sky-500/40 text-sky-600" },
        late: { text: t("investor_ledger.late", { defaultValue: "Kech qo'shilgan" }), cls: "border-amber-500/40 text-amber-600" },
        leasing: { text: t("investor_ledger.leasing", { defaultValue: "Lizing" }), cls: "border-orange-500/40 text-orange-600" },
        given: { text: t("investor_ledger.given_to", { defaultValue: "Investorga berildi" }), cls: "border-green-600/40 text-green-600" },
        taken: { text: t("investor_ledger.taken_from", { defaultValue: "Investordan olindi" }), cls: "border-destructive/40 text-destructive" },
    }
    return (
        <div className="flex min-w-0 flex-col gap-4">
            <Card className="min-w-0">
                <CardContent className="overflow-x-auto p-0">
                    <table className="w-full min-w-[720px]">
                        <thead className="border-b bg-muted/50">
                            <tr>
                                <th className={th}>{t("office_fund.date", { defaultValue: "Sana" })}</th>
                                <th className={th}>{t("office_fund.type", { defaultValue: "Turi" })}</th>
                                <th className={cn(th, "text-right")}>{t("office_fund.amount", { defaultValue: "Summa" })}</th>
                                <th className={th}>{t("office_fund.comment", { defaultValue: "Izoh" })}</th>
                                <th className={cn(th, "text-right")}>{t("investor_ledger.balance_after", { defaultValue: "Balans" })}</th>
                                <th className="w-10" />
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {investor.transactions.map((x, i) => {
                                const k = KIND[x.kind]
                                const row = x.id === null ? undefined : editableRows.get(x.id)
                                return (
                                    <tr key={`${x.kind}-${x.id ?? x.date}-${i}`}>
                                        <td className={cn(td, "whitespace-nowrap tabular-nums")}>{format(new Date(x.date), "dd.MM.yyyy")}</td>
                                        <td className={td}>
                                            <Badge variant="outline" className={k.cls}>
                                                {k.text}
                                            </Badge>
                                        </td>
                                        <td className={cn(td, "whitespace-nowrap text-right font-semibold tabular-nums")}>
                                            {amountText(num(x.amount))}
                                        </td>
                                        <td className={cn(td, "max-w-[360px] whitespace-pre-wrap break-words text-muted-foreground")}>
                                            {x.kind === "due" || x.kind === "leasing" ? label(x.comment) : x.comment || "—"}
                                        </td>
                                        <td className={cn(td, "whitespace-nowrap text-right tabular-nums", balanceTone(x.balance))}>{amountText(x.balance)}</td>
                                        <td className="pr-3 pt-1.5">
                                            {editable && row && (
                                                <TableActions
                                                    {...(x.old ? {} : { onEdit: () => edit(row) })}
                                                    onDelete={() => remove(`kontragent/entries/${row.id}`)}
                                                />
                                            )}
                                        </td>
                                    </tr>
                                )
                            })}
                            {!investor.transactions.length && (
                                <tr>
                                    <td colSpan={6} className="p-6 text-center text-sm text-muted-foreground">
                                        {t("office_fund.empty", { defaultValue: "Hali yozuv yo'q" })}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </CardContent>
            </Card>
            {others.length > 0 && (
                <Card className="min-w-0">
                    <CardContent className="flex flex-col gap-3 p-4">
                        <h2 className="text-base font-semibold">
                            {t("investor_ledger.others", { defaultValue: "Tovar va xizmat yozuvlari (balansga kirmaydi)" })}
                        </h2>
                        <LedgerTable rows={others} hideBalance />
                    </CardContent>
                </Card>
            )}
            <Modal title={t("contragent.tx.edit_title")} modalKey={ENTRY_EDIT}>
                {editing && <EntryEditForm key={editing.id} row={editing} modalKey={ENTRY_EDIT} />}
            </Modal>
        </div>
    )
}
