import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { AlertTriangle, Check, Lightbulb, RotateCcw, Send } from "lucide-react"
import { useRef, useState } from "react"
import type { ActionProposal, FeatureRequest } from "./types"

export const ProposalCard = ({
    proposal,
    onAction,
}: {
    proposal: ActionProposal
    onAction: (action: "approve" | "reject" | "undo") => void | Promise<void>
}) => {
    const [confirmDanger, setConfirmDanger] = useState(false)
    // So'rov tugaguncha tugmalar bloklanadi (qo'sh bosish — bitta so'rov)
    const [acting, setActing] = useState(false)
    const actingRef = useRef(false)
    const run = async (action: "approve" | "reject" | "undo") => {
        if (actingRef.current) return
        actingRef.current = true
        setActing(true)
        try {
            await onAction(action)
        } finally {
            actingRef.current = false
            setActing(false)
        }
    }
    const s = proposal.status

    return (
        <div
            className={cn(
                "overflow-hidden rounded-xl border bg-card",
                proposal.danger ? "border-destructive/40" : "border-border",
            )}
        >
            <div
                className={cn(
                    "flex items-center justify-between gap-3 border-b px-4 py-2.5",
                    proposal.danger ? "border-destructive/30 bg-destructive/5" : "border-border bg-muted/30",
                )}
            >
                <div className="min-w-0">
                    <div className="flex items-center gap-2 font-medium">
                        {proposal.danger && <AlertTriangle className="h-4 w-4 text-destructive" />}
                        {proposal.title}
                    </div>
                    <div className="truncate text-xs text-muted-foreground">{proposal.target}</div>
                </div>
                <StatusBadge status={s} />
            </div>

            <div className="divide-y divide-border/60">
                {proposal.changes.map((c) => (
                    <div key={c.field} className="grid grid-cols-[120px_1fr] gap-3 px-4 py-2.5 text-sm sm:grid-cols-[140px_1fr_1fr]">
                        <div className="text-muted-foreground">{c.field}</div>
                        <div className="text-muted-foreground line-through decoration-destructive/60">{c.before}</div>
                        <div className="col-start-2 font-medium text-emerald-700 dark:text-emerald-400 sm:col-start-3">
                            {c.after}
                        </div>
                    </div>
                ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 px-4 py-2.5">
                <span className="text-xs text-muted-foreground">
                    {s === "pending" ? "Sizning nomingizdan saqlanadi"
                    : s === "approved" ? "Sizning nomingizdan saqlandi"
                    : s === "stale" ? "Ma'lumot o'zgargan — hech narsa saqlanmadi"
                    : s === "failed" ? proposal.error || "Bajarilmadi"
                    : ""}
                </span>
                <div className="flex gap-2">
                    {s === "pending" && !confirmDanger && (
                        <>
                            <Button size="sm" variant="ghost" disabled={acting}
                                onClick={() => run("reject")}>
                                Bekor qilish
                            </Button>
                            <Button
                                size="sm"
                                variant={proposal.danger ? "destructive" : "default"}
                                disabled={acting}
                                onClick={() => (proposal.danger ? setConfirmDanger(true) : run("approve"))}
                            >
                                <Check className="h-4 w-4" /> Tasdiqlash
                            </Button>
                        </>
                    )}
                    {s === "pending" && confirmDanger && (
                        <>
                            <span className="self-center text-sm text-destructive">Rostdan o'chirilsinmi?</span>
                            <Button size="sm" variant="ghost" disabled={acting} onClick={() => setConfirmDanger(false)}>
                                Yo'q
                            </Button>
                            <Button size="sm" variant="destructive" disabled={acting} onClick={() => run("approve")}>
                                Ha, o'chirish
                            </Button>
                        </>
                    )}
                    {s === "approved" && proposal.can_undo !== false && (
                        <Button size="sm" variant="outline" disabled={acting}
                            onClick={() => run("undo")}>
                            <RotateCcw className="h-4 w-4" /> Qaytarish
                        </Button>
                    )}
                </div>
            </div>
        </div>
    )
}

export const StatusBadge = ({ status }: { status: ActionProposal["status"] }) => {
    const map = {
        pending: ["Tasdiq kutilmoqda", "bg-amber-500/10 text-amber-700 dark:text-amber-400"],
        approved: ["Bajarildi", "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"],
        rejected: ["Bekor qilindi", "bg-muted text-muted-foreground"],
        undone: ["Qaytarildi", "bg-muted text-muted-foreground"],
        stale: ["Eskirgan", "bg-amber-500/10 text-amber-700 dark:text-amber-400"],
        failed: ["Bajarilmadi", "bg-destructive/10 text-destructive"],
    } as const
    const [label, cls] = map[status]
    return <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-medium", cls)}>{label}</span>
}

/* ---------- jamoaga taklif kartochkasi ---------- */
export const FeatureCard = ({
    feature,
    onSend,
}: {
    feature: FeatureRequest
    onSend: () => void
}) => {
    const rows: [string, string | undefined][] = [
        ["Bo'lim", feature.section],
        ["Hozir", feature.now],
        ["Kerak", feature.want],
        ["Foyda", feature.why],
        ["Ma'lumot manbasi", feature.source],
        ["Misol", feature.example],
        ["Ochiq savollar", feature.open_questions],
    ]
    return (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
            <div className="flex items-center justify-between gap-3 border-b border-border bg-muted/30 px-4 py-2.5">
                <div className="flex items-center gap-2 font-medium">
                    <Lightbulb className="h-4 w-4 text-amber-500" /> Taklif — jamoaga
                </div>
                <div className="flex gap-1.5 text-xs">
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 font-medium text-primary">{feature.kind}</span>
                    <span className="rounded-full bg-muted px-2 py-0.5 text-muted-foreground">
                        Shoshilinch: {feature.urgency}
                    </span>
                </div>
            </div>
            <dl className="divide-y divide-border/60 text-sm">
                {rows
                    .filter(([, v]) => v)
                    .map(([k, v]) => (
                        <div key={k} className="grid grid-cols-[130px_1fr] gap-3 px-4 py-2">
                            <dt className="text-muted-foreground">{k}</dt>
                            <dd>{v}</dd>
                        </div>
                    ))}
            </dl>
            <div className="flex items-center justify-between gap-2 border-t border-border/60 px-4 py-2.5">
                <span className="text-xs text-muted-foreground">
                    {feature.status === "sent" ? "IMB TECH guruhiga yuborildi · javob shu yerga keladi" : "Noto'g'ri joyi bo'lsa — chatga yozing, tuzataman"}
                </span>
                {feature.status === "draft" ?
                    <Button size="sm" onClick={onSend}>
                        <Send className="h-4 w-4" /> Yuborish
                    </Button>
                :   <span className="flex items-center gap-1 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                        <Check className="h-4 w-4" /> Yuborildi
                    </span>
                }
            </div>
        </div>
    )
}
