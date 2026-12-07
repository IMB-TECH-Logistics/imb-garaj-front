import { Combobox } from "@/components/ui/combobox"
import { formatMoney } from "@/lib/format-money"
import { cn } from "@/lib/utils"
import { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { roundMoney } from "@/lib/number-format"
import { fmtDate, CloseBreakdown, money, n } from "./api"

export const Money = ({ v, dir }: { v: number | string | null; dir?: "in" | "out" | undefined }) => {
    if (v === null) return <span className="tabular-nums whitespace-nowrap text-muted-foreground">—</span> // summa yashirin (G-42)
    const x = n(v)
    if (roundMoney(x) === 0) return <span className="font-semibold tabular-nums whitespace-nowrap text-muted-foreground">0</span> // «±0» emas (GARAJ-06-UI-01)
    const sign = dir ? (dir === "in" ? "+" : "-") : x < 0 ? "-" : "+"
    const pos = dir ? dir === "in" : x >= 0
    return <span className={cn("font-semibold tabular-nums whitespace-nowrap", pos ? "text-green-600" : "text-destructive")}>{sign}{formatMoney(Math.abs(x))}</span>
}

export const Party = ({ name, trip, plate }: { name: string | null; trip: number | null; plate?: string | null | undefined }) => {
    const { t } = useTranslation()
    if (plate)
        return (
            <div className="flex flex-col">
                <span className="whitespace-nowrap tabular-nums">{plate}</span>
                <span className="text-xs text-muted-foreground whitespace-nowrap">{name || "—"}</span>
            </div>
        )
    return (
        <div className="flex flex-col">
            <span className="whitespace-nowrap">{name || "—"}</span>
            {trip && <span className="text-xs text-muted-foreground">{t("fin.kv2.turnover_n", { id: trip })}</span>}
        </div>
    )
}

export const KindWithFrom = ({ label, from }: { label: string; from: string | null }) => {
    const { t } = useTranslation()
    if (!from) return <>{label}</>
    return (
        <div className="flex flex-col">
            <span>{label}</span>
            <span className="text-xs text-muted-foreground whitespace-nowrap">{t("fin.kv2.from_who", { name: from })}</span>
        </div>
    )
}

export const Note = ({ v }: { v: string | null | undefined }) => <span className="text-muted-foreground line-clamp-2 max-w-48">{v || "—"}</span>

export const CloseLines = ({ c }: { c: CloseBreakdown }) => {
    const { t } = useTranslation()
    return (
        <div className="flex flex-col text-xs tabular-nums whitespace-nowrap">
            {roundMoney(n(c.earned)) !== 0 && <span>{t("fin.kv2.trip_cash_paren")}: <span className="text-green-600">+{money(c.earned)}</span></span>}
            {roundMoney(n(c.avans_left)) !== 0 && (
                <span>
                    {roundMoney(n(c.avans_left)) > 0 ? t("fin.kv2.advance_left") : t("fin.kv2.advance_overspent")}:{" "}
                    <span className={roundMoney(n(c.avans_left)) > 0 ? "text-green-600" : "text-destructive"}>{roundMoney(n(c.avans_left)) > 0 ? "+" : "-"}{money(Math.abs(n(c.avans_left)))}</span>
                </span>
            )}
            {roundMoney(n(c.salary)) !== 0 && <span>{t("table.monthly_salary")}: <span className="text-destructive">-{money(c.salary)}</span></span>}
            {!!c.salary_changes?.length && <span className="text-destructive font-medium">{t("fin.kv2.salary_changed_badge")}</span>}
        </div>
    )
}

// G-28: kassir yopish so'rovida tarifdan farqli oylikni qizil ko'radi: «tarif X → Y, sabab: ...»
export const SalaryChanges = ({ items }: { items: CloseBreakdown["salary_changes"] }) => {
    const { t } = useTranslation()
    if (!items?.length) return null
    return (
        <div className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive" data-salary-changes>
            <p className="font-medium">{t("fin.kv2.salary_changed_title")}</p>
            <ul className="mt-1 flex flex-col gap-1">
                {items.map((i) => (
                    <li key={i.order}>
                        {t("fin.kv2.salary_change_line", {
                            route: i.route || `#${i.order}`,
                            tariff: money(i.tariff),
                            amount: money(i.amount),
                            reason: i.reason || "—",
                        })}
                    </li>
                ))}
            </ul>
        </div>
    )
}

export const DateCell = ({ v }: { v: string | null }) => <span className="whitespace-nowrap text-muted-foreground">{fmtDate(v)}</span>

export const Head = ({ left, right }: { left: ReactNode; right?: ReactNode | undefined }) => (
    <div className="flex flex-wrap justify-between items-center gap-3 mb-3">
        <div className="flex items-center gap-2 flex-wrap">{left}</div>
        <div className="flex items-center gap-2 flex-wrap ml-auto">{right}</div>
    </div>
)

export const Filter = ({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: [string, string][] }) => (
    <Combobox
        label=""
        options={options.map(([id, name]) => ({ id, name }))}
        value={value}
        setValue={(v) => v != null && v !== "" && onChange(String(v))}
        labelKey="name"
        valueKey="id"
        isClearIcon={false}
        isSearch={false}
        className="h-10 w-44"
    />
)

export const Part = ({ v, sign }: { v: number | string | undefined; sign: "+" | "-" }) => {
    const x = n(v)
    if (roundMoney(x) === 0) return <span className="text-muted-foreground">—</span> // 0,01 → «−0» emas (GARAJ-06-UI-01)
    const plus = sign === "+" ? x > 0 : x < 0
    return <span className={cn("tabular-nums whitespace-nowrap font-medium", plus ? "text-green-600" : "text-destructive")}>{plus ? "+" : "-"}{money(Math.abs(x))}</span>
}
