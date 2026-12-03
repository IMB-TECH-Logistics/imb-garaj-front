import { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { cn } from "@/lib/utils"
import { formatIntUz } from "@/lib/number-format"

export const fmt = formatIntUz

export function WalletIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" />
            <path d="M3 5v14a2 2 0 0 0 2 2h16v-5" />
            <path d="M18 12a2 2 0 0 0 0 4h4v-4Z" />
        </svg>
    )
}

export function ArrowUpIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M7 17l5-5 5 5" />
            <path d="M7 11l5-5 5 5" />
        </svg>
    )
}

export function ArrowDownIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M7 7l5 5 5-5" />
            <path d="M7 13l5 5 5-5" />
        </svg>
    )
}

export function StatCard({ label, value, icon, color, hint, failed, pending }: { label: string; value: number; icon: ReactNode; color: "blue" | "emerald" | "red"; hint?: string | undefined; failed?: boolean | undefined; pending?: boolean | undefined }) {
    const { t } = useTranslation()
    const colors = {
        blue: "text-blue-600 bg-blue-500/10",
        emerald: "text-emerald-600 bg-emerald-500/10",
        red: "text-red-600 bg-red-500/10",
    }
    return (
        <div className="flex items-center gap-3 rounded-xl border bg-card px-4 py-3">
            <div className={cn("size-9 rounded-lg flex items-center justify-center shrink-0", colors[color])}>
                {icon}
            </div>
            <div className="min-w-0">
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="text-sm font-semibold truncate">{failed || pending ? "—" : `${fmt(value)} ${t("page.som")}`}</p>
                {failed ? (
                    <p className="text-[10px] text-destructive truncate">{t("messages.not_loaded")}</p>
                ) : (
                    hint && <p className="text-[10px] text-muted-foreground truncate">{hint}</p>
                )}
            </div>
        </div>
    )
}
