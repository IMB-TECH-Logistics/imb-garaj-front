import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { amountText, num } from "@/pages/home/kontragent/api"
import { useTranslation } from "react-i18next"
import { LeaseVehicle, ScheduleRow } from "./calc"

export const useKindLabel = () => {
    const { t } = useTranslation()
    return (k: LeaseVehicle["kind"]) =>
        k === "truck" ? t("investor_shares.trucks", { defaultValue: "Mashina" })
        : k === "trailer" ? t("investor_shares.trailers", { defaultValue: "Tirkama" })
        : t("investor_shares.others", { defaultValue: "Boshqa" })
}

const STATUS: Record<ScheduleRow["status"], { text: string; cls: string }> = {
    paid: { text: "To'langan", cls: "border-green-600/40 bg-green-600/10 text-green-700" },
    partial: { text: "Qisman", cls: "border-amber-500/40 bg-amber-500/10 text-amber-700" },
    overdue: { text: "Kechikkan", cls: "border-destructive/40 bg-destructive/10 text-destructive" },
    due: { text: "Shu oy", cls: "border-primary/40 bg-primary/10 text-primary" },
    upcoming: { text: "Kutilmoqda", cls: "text-muted-foreground" },
    closed: { text: "Yopilgan", cls: "text-muted-foreground" },
}

export const StatusBadge = ({ status }: { status: ScheduleRow["status"] }) => {
    const { t } = useTranslation()
    const s = STATUS[status]
    return (
        <Badge variant="outline" className={cn("font-normal", s.cls)}>
            {t(`leasing.status.${status}`, { defaultValue: s.text })}
        </Badge>
    )
}

const decimalText = (raw: string) => {
    const [whole, ...rest] = raw.replace(/[^\d.,]/g, "").replace(/\./g, ",").split(",")
    if (!whole && !rest.length) return ""
    return amountText(num(whole)) + (rest.length ? `,${rest.join("").slice(0, 2)}` : "")
}

export const inputText = (v: number) => decimalText(String(Math.round(v * 100) / 100))

type MoneyInputProps = { value: string; onChange: (v: string) => void; placeholder?: string; autoFocus?: boolean; decimal?: boolean }

export const MoneyInput = ({ value, onChange, placeholder, autoFocus, decimal }: MoneyInputProps) => (
    <Input
        fullWidth
        inputMode={decimal ? "decimal" : "numeric"}
        autoFocus={autoFocus}
        placeholder={placeholder ?? "0"}
        className="text-right tabular-nums"
        value={value}
        onChange={(e) => {
            if (decimal) return onChange(decimalText(e.target.value))
            const digits = e.target.value.replace(/\D/g, "")
            onChange(digits ? amountText(num(digits)) : "")
        }}
    />
)

export const money = (v: string) => num(v.replace(/[^\d,]/g, "").replace(",", "."))

export const Field = ({ label, children, hint, className }: { label: string; children: React.ReactNode; hint?: string | undefined; className?: string }) => (
    <label className={cn("flex flex-col gap-1.5 text-sm font-medium", className)}>
        {label}
        {children}
        {hint && <span className="text-xs font-normal text-muted-foreground">{hint}</span>}
    </label>
)

export const PaidBar = ({ value, className }: { value: number; className?: string }) => (
    <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)} className={cn("w-full overflow-hidden rounded-full bg-muted", className)}>
        <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(value, 1) * 100}%` }} />
    </div>
)

export const Stat = ({ label, value, sub, tone }: { label: string; value: string; sub?: string | undefined; tone?: string | undefined }) => (
    <div className="rounded-lg bg-muted/50 p-4">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className={cn("text-xl font-bold tabular-nums", tone)}>{value}</p>
        {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
    </div>
)
