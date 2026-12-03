import { Badge } from "@/components/ui/badge"
import { formatMoney } from "@/lib/format-money"
import { cn } from "@/lib/utils"
import { format } from "date-fns"
import { useTranslation } from "react-i18next"
import { type IncomeType, useIncomeTypeOptions } from "./income-modal"
import { Action, Preview, Choice, StationOption, NEW_STATION } from "./import-types"

export const ImportLineRow = ({ line, choice, actionOptions, stationOptions, kontragents, incomeTypeOptions, setChoice }: {
    line: Preview["lines"][number]
    choice: Choice | undefined
    actionOptions: { value: string; label: string }[]
    stationOptions: StationOption[]
    kontragents: { id: number | string; name: string }[]
    incomeTypeOptions: ReturnType<typeof useIncomeTypeOptions>
    setChoice: (key: string, patch: Partial<Choice>) => void
}) => {
    const { t } = useTranslation()
    const isIn = Number(line.credit) > 0
    const amount = isIn ? line.credit : line.debit
    return (
        <tr key={line.key} className={cn("border-t align-top", line.duplicate && "opacity-50")}>
            <td className="px-2 py-2 whitespace-nowrap">
                {format(new Date(line.operated_at), "dd.MM.yyyy HH:mm")}
            </td>
            <td className="px-2 py-2 min-w-[220px]">
                <div className="font-medium">{line.counterparty_name}</div>
                <div className="text-xs text-muted-foreground line-clamp-2" title={line.purpose}>
                    {line.purpose}
                </div>
            </td>
            <td
                className={cn(
                    "px-2 py-2 text-right tabular-nums whitespace-nowrap font-medium",
                    isIn ? "text-emerald-600" : "text-rose-600",
                )}
            >
                {isIn ? "+" : "−"}
                {formatMoney(Number(amount))}
            </td>
            <td className="px-2 py-2">
                {line.duplicate ?
                    <Badge variant="outline">{t("bank_page.import.already")}</Badge>
                :   <select
                        className="h-8 rounded-md border border-input bg-background shadow-sm px-2"
                        value={choice?.action}
                        onChange={(e) => setChoice(line.key, { action: e.target.value as Action })}
                    >
                        {actionOptions
                            .filter((o) =>
                                o.value === "approve_request" ? !!line.request
                                : isIn ? o.value === "income" || o.value === "skip"
                                : o.value !== "income",
                            )
                            .map((o) => (
                                <option key={o.value} value={o.value}>
                                    {o.label}
                                </option>
                            ))}
                    </select>
                }
            </td>
            <td className="px-2 py-2 min-w-[220px]">
                {!line.duplicate && choice?.action === "approve_request" ?
                    <span className="text-xs text-emerald-700">{choice.label}</span>
                : !line.duplicate && choice?.action === "station_top_up" ?
                    <div className="flex flex-col gap-1">
                        <select
                            className="h-8 rounded-md border border-input bg-background shadow-sm px-2"
                            value={choice.petrol_station ? String(choice.petrol_station) : NEW_STATION}
                            onChange={(e) =>
                                e.target.value === NEW_STATION ?
                                    setChoice(line.key, {
                                        petrol_station: null,
                                        new_station_name: choice.new_station_name || line.counterparty_name,
                                    })
                                :   setChoice(line.key, { petrol_station: Number(e.target.value), new_station_name: null })
                            }
                        >
                            <option value={NEW_STATION}>{t("bank_page.import.new_station")}</option>
                            {stationOptions.map((s) => (
                                <option key={s.id} value={s.id}>
                                    {s.name}
                                </option>
                            ))}
                        </select>
                        {!choice.petrol_station && (
                            <input
                                className="h-8 rounded-md border border-input bg-background shadow-sm px-2"
                                value={choice.new_station_name ?? ""}
                                onChange={(e) => setChoice(line.key, { new_station_name: e.target.value })}
                            />
                        )}
                    </div>
                : !line.duplicate && choice?.action === "kontragent_out" ?
                    <div className="flex flex-col gap-1">
                        <select
                            className="h-8 rounded-md border border-input bg-background shadow-sm px-2"
                            value={choice.kontragent ? String(choice.kontragent) : NEW_STATION}
                            onChange={(e) =>
                                setChoice(line.key, {
                                    kontragent: e.target.value === NEW_STATION ? null : Number(e.target.value),
                                    new_kontragent_name: choice.new_kontragent_name || line.counterparty_name,
                                })
                            }
                        >
                            <option value={NEW_STATION}>{t("bank_page.import.new_kontragent")}</option>
                            {(kontragents ?? []).map((k) => (
                                <option key={k.id} value={k.id}>
                                    {k.name}
                                </option>
                            ))}
                        </select>
                        {!choice.kontragent && (
                            <input
                                className="h-8 rounded-md border border-input bg-background shadow-sm px-2"
                                value={choice.new_kontragent_name ?? ""}
                                onChange={(e) => setChoice(line.key, { new_kontragent_name: e.target.value })}
                            />
                        )}
                    </div>
                : !line.duplicate && choice?.action === "to_kassa" ?
                    <span className="text-xs text-muted-foreground">{t("bank_page.expense_kassa_hint")}</span>
                : !line.duplicate && choice?.action === "income" ?
                    <div className="flex flex-col gap-1">
                        <select
                            className="h-8 rounded-md border border-input bg-background shadow-sm px-2"
                            value={choice.income_type ?? "bank_boshqa"}
                            onChange={(e) =>
                                setChoice(line.key, {
                                    income_type: e.target.value as IncomeType,
                                    new_kontragent_name:
                                        choice.new_kontragent_name || line.counterparty_name,
                                })
                            }
                        >
                            {incomeTypeOptions.map((o) => (
                                <option key={o.id} value={o.id}>
                                    {o.name}
                                </option>
                            ))}
                        </select>
                        {choice.income_type === "bank_kontragent" && (
                            <select
                                className="h-8 rounded-md border border-input bg-background shadow-sm px-2"
                                value={choice.kontragent ? String(choice.kontragent) : NEW_STATION}
                                onChange={(e) =>
                                    setChoice(line.key, {
                                        kontragent:
                                            e.target.value === NEW_STATION ? null : Number(e.target.value),
                                    })
                                }
                            >
                                <option value={NEW_STATION}>{t("bank_page.import.new_kontragent")}</option>
                                {(kontragents ?? []).map((k) => (
                                    <option key={k.id} value={k.id}>
                                        {k.name}
                                    </option>
                                ))}
                            </select>
                        )}
                        {choice.income_type === "bank_kontragent" && !choice.kontragent && (
                            <input
                                className="h-8 rounded-md border border-input bg-background shadow-sm px-2"
                                value={choice.new_kontragent_name ?? ""}
                                onChange={(e) => setChoice(line.key, { new_kontragent_name: e.target.value })}
                            />
                        )}
                        {choice.income_type === "bank_boshqa" && (
                            <input
                                className="h-8 w-full rounded-md border border-input bg-background shadow-sm px-2"
                                value={choice.label}
                                onChange={(e) => setChoice(line.key, { label: e.target.value })}
                            />
                        )}
                    </div>
                : !line.duplicate && choice && choice.action !== "skip" ?
                    <input
                        className="h-8 w-full rounded-md border border-input bg-background shadow-sm px-2"
                        value={choice.label}
                        onChange={(e) => setChoice(line.key, { label: e.target.value })}
                    />
                :   null}
            </td>
        </tr>
    )
}
