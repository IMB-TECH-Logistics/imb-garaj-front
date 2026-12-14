import { Badge } from "@/components/ui/badge"
import { useHasAction } from "@/constants/useUser"
import { cn } from "@/lib/utils"
import { useNavigate } from "@tanstack/react-router"
import { ChevronRight, FileText, Pencil } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { AgreedDialog } from "./agreed"
import { cash, LeaseContract, LeaseVehicle } from "./calc"
import { PaidBar, StatusBadge, useKindLabel } from "./parts"

const th = "px-3 py-2.5 text-right text-sm font-medium text-muted-foreground whitespace-nowrap"
const td = "px-3 py-2.5 text-right text-sm tabular-nums whitespace-nowrap"
const left = "text-left"

export const vehicleKey = (v: LeaseVehicle) => `${v.kind}:${v.plate}`
export const dmy = (s: string) => s.split("-").reverse().join(".")

export const ContractsTable = ({ rows, className }: { rows: LeaseContract[]; className?: string }) => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const kind = useKindLabel()
    const editable = useHasAction("investor_control")
    const [agreeing, setAgreeing] = useState<LeaseContract | null>(null)
    const open = (id: number) => navigate({ to: "/investor-lizing/$id", params: { id: String(id) } })
    return (
        <>
            <div className={cn("overflow-x-auto", className)}>
                <table className="w-full min-w-[1040px]">
                    <thead className="bg-muted/50">
                        <tr>
                            <th className={cn(th, left)}>{t("leasing.number", { defaultValue: "Shartnoma" })}</th>
                            <th className={cn(th, left)}>{t("leasing.vehicles", { defaultValue: "Mashina" })}</th>
                            <th className={th}>{t("leasing.paper", { defaultValue: "Shartnoma (oyiga)" })}</th>
                            <th className={th}>{t("leasing.agreed", { defaultValue: "Kelishilgan (oyiga)" })}</th>
                            <th className={cn(th, "w-56")}>{t("leasing.paid_of", { defaultValue: "To'langan / jami" })}</th>
                            <th className={th}>{t("leasing.remaining", { defaultValue: "Qolgan" })}</th>
                            <th className={th}>{t("leasing.next", { defaultValue: "Keyingi to'lov" })}</th>
                            <th className={cn(th, left)}>{t("leasing.state", { defaultValue: "Holat" })}</th>
                            <th className="w-8" />
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {rows.map((c) => {
                            const s = c.summary
                            return (
                                <tr key={c.id} className="cursor-pointer hover:bg-muted/40" onClick={() => open(c.id)}>
                                    <td className={cn(td, left)}>
                                        <div className="flex items-center gap-2">
                                            {c.has_file && <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />}
                                            <div>
                                                <p className="font-medium">{c.number}</p>
                                                <p className="text-xs text-muted-foreground">{c.company || "—"}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className={cn(td, left)}>
                                        {c.vehicles.map((v) => (
                                            <p key={vehicleKey(v)}>
                                                {v.plate} <span className="text-xs text-muted-foreground">{kind(v.kind)}</span>
                                            </p>
                                        ))}
                                    </td>
                                    <td className={cn(td, "text-muted-foreground")}>{cash(c.plan.length ? (s.next?.paper ?? 0) : c.monthly, c.currency)}</td>
                                    <td className={td}>
                                        <div className="flex items-center justify-end gap-1">
                                            {c.agreed_monthly === null ?
                                                <span className="text-muted-foreground">{t("leasing.agreed_none", { defaultValue: "kiritilmagan" })}</span>
                                            :   <div>
                                                    <p className="font-semibold">{cash(c.agreed_monthly, c.currency)}</p>
                                                    <p className="text-xs text-muted-foreground">
                                                        {t("leasing.agreed_since", { defaultValue: "{{m}} dan", m: c.agreed_from?.split("-").reverse().join(".") })}
                                                    </p>
                                                </div>
                                            }
                                            {editable && !c.closed && (
                                                <button
                                                    type="button"
                                                    aria-label={t("leasing.agreed_title", { defaultValue: "Investor haqiqatda to'laydi" })}
                                                    className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                                                    onClick={(e) => {
                                                        e.stopPropagation()
                                                        setAgreeing(c)
                                                    }}
                                                >
                                                    <Pencil className="h-4 w-4" />
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                    <td className={td}>
                                        <div className="flex flex-col items-end gap-1">
                                            <span>
                                                {cash(s.paid, c.currency)} <span className="text-muted-foreground">/ {cash(s.total, c.currency)}</span>
                                            </span>
                                            <PaidBar value={s.progress} className="h-1.5 w-40" />
                                        </div>
                                    </td>
                                    <td className={td}>
                                        <p className="font-semibold">{cash(s.remaining, c.currency)}</p>
                                        <p className="text-xs text-muted-foreground">{t("leasing.months_left", { defaultValue: "{{n}} oy qoldi", n: s.months_left })}</p>
                                    </td>
                                    <td className={td}>
                                        {s.next ?
                                            <>
                                                <p>{dmy(s.next.due_date)}</p>
                                                <p className="text-xs text-muted-foreground">{cash(s.next.amount, c.currency)}</p>
                                            </>
                                        :   "—"}
                                    </td>
                                    <td className={cn(td, left)}>
                                        {c.closed ?
                                            <Badge variant="secondary" className="font-normal">{t("leasing.closed", { defaultValue: "Yopilgan" })}</Badge>
                                        : s.overdue > 0 ?
                                            <div className="flex flex-col items-start gap-0.5">
                                                <StatusBadge status="overdue" />
                                                <span className="text-xs text-destructive">{cash(s.overdue, c.currency)}</span>
                                            </div>
                                        : s.remaining === 0 ?
                                            <StatusBadge status="paid" />
                                        :   <Badge variant="outline" className="font-normal">{t("leasing.on_time", { defaultValue: "O'z vaqtida" })}</Badge>}
                                    </td>
                                    <td className={td}>
                                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>
            {agreeing && <AgreedDialog key={agreeing.id} contract={agreeing} onClose={() => setAgreeing(null)} />}
        </>
    )
}
