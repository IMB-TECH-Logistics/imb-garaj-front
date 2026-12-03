import { cn } from "@/lib/utils"
import { AlertTriangle, Check, ChevronDown, CircleSlash, Loader2, Lock } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import type { ToolStep } from "./types"

export const THINKING_WORDS = ["O'ylayapman", "Tekshiryapman", "Tayyorlayapman", "Ko'rib chiqyapman", "Mulohaza qilyapman"]

/** Hisoblagich boshlanishi: yangi xabar — shu brauzerda ko'ringan payt (0s dan); eski xabar (sahifa qayta
 *  ochilgan) — server vaqti, lekin kompyuter soati farqi sabab manfiy/katta bo'lib ketmasin. */
export const useStartTime = (since?: string) => {
    const [mounted] = useState(() => Date.now())
    return useMemo(() => {
        const created = since ? new Date(since).getTime() : NaN
        if (!Number.isFinite(created) || Math.abs(mounted - created) < 120_000) return mounted
        return Math.min(created, mounted)
    }, [since, mounted])
}

export const useSeconds = (since?: string) => {
    const start = useStartTime(since)
    const [now, setNow] = useState(Date.now())
    useEffect(() => {
        const t = setInterval(() => setNow(Date.now()), 1000)
        return () => clearInterval(t)
    }, [])
    return Math.max(0, Math.floor((now - start) / 1000))
}

export const ThinkingLabel = ({ since, label }: { since?: string | undefined; label?: string | undefined }) => {
    const sec = useSeconds(since)
    const word = label || THINKING_WORDS[Math.floor(sec / 3) % THINKING_WORDS.length]
    return (
        <span className="inline-flex items-center gap-1.5">
            <span className="animate-pulse">{word}…</span>
            <span className="tabular-nums text-xs text-muted-foreground/70">({sec}s)</span>
        </span>
    )
}

/* ---------- tool qadamlari ---------- */
export const Steps = ({ steps, live, since }: { steps: ToolStep[]; live?: boolean | undefined; since?: string | undefined }) => {
    // null = foydalanuvchi bosmagan (standart: yopiq); bosilsa — o'sha holat saqlanadi
    const [open, setOpen] = useState<boolean | null>(null)
    const running = steps.find((s) => s.status === "running")
    const denied = steps.some((s) => s.status === "denied")
    const expanded = open ?? false
    const last = steps[steps.length - 1]

    return (
        <div className="rounded-lg border border-border/70 bg-muted/30 text-sm">
            <button
                type="button"
                onClick={() => setOpen(!expanded)}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-muted-foreground hover:text-foreground"
            >
                {running || live ?
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                : denied ?
                    <Lock className="h-3.5 w-3.5 text-destructive" />
                :   <Check className="h-3.5 w-3.5 text-emerald-600" />}
                <span className="flex-1 truncate">
                    {running ? running.label + "…"
                    : live ?
                        // qadam bor — almashuvchi so'z emas, oxirgi HAQIQIY qadam nomi + soniya
                        <ThinkingLabel since={since} label={last?.label} />
                    : denied ? "Ruxsat tekshirildi — rad etildi"
                    : `${steps.length} ta amal bajarildi`}
                </span>
                <ChevronDown
                    className={cn("h-4 w-4 transition-transform", expanded && "rotate-180")}
                />
            </button>
            {expanded && (
                <ol className="border-t border-border/60 px-3 py-2 space-y-1.5">
                    {steps.map((s) => (
                        <li key={s.id} className="flex items-start gap-2">
                            <span className="mt-0.5">
                                {s.status === "running" ?
                                    <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                                : s.status === "denied" ?
                                    <CircleSlash className="h-3.5 w-3.5 text-destructive" />
                                : s.status === "error" ?
                                    <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                                :   <Check className="h-3.5 w-3.5 text-emerald-600" />}
                            </span>
                            <span>
                                <span className="text-foreground">{s.label}</span>
                                {s.detail && (
                                    <span className="block font-mono text-xs text-muted-foreground">
                                        {s.detail}
                                    </span>
                                )}
                            </span>
                        </li>
                    ))}
                </ol>
            )}
        </div>
    )
}

/* ---------- jadval ---------- */
