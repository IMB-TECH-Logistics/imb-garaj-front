import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
    AlertTriangle,
    Check,
    ChevronDown,
    CircleSlash,
    FileSpreadsheet,
    FileText,
    Image as ImageIcon,
    Lightbulb,
    Loader2,
    MessageCircleQuestion,
    Mic,
    Lock,
    RotateCcw,
    Send,
    X,
} from "lucide-react"
import { Fragment, ReactNode, useEffect, useMemo, useState } from "react"
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Legend,
    Line,
    LineChart,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts"
import type {
    ActionProposal,
    Attachment,
    ChartPart,
    FeatureRequest,
    TablePart,
    ToolStep,
} from "./types"

/* ---------- oddiy markdown: **qalin**, «- » ro'yxat, bo'sh qator = paragraf ---------- */
const inline = (s: string): ReactNode[] =>
    s.split(/(\*\*[^*]+\*\*)/g).map((chunk, i) =>
        chunk.startsWith("**") && chunk.endsWith("**") ?
            <strong key={i} className="font-semibold text-foreground">
                {chunk.slice(2, -2)}
            </strong>
        :   <Fragment key={i}>{chunk}</Fragment>,
    )

export const RichText = ({ text }: { text: string }) => {
    const blocks = text.split(/\n{2,}/)
    return (
        <div className="space-y-2.5 leading-relaxed text-[15px]">
            {blocks.map((b, i) => {
                const lines = b.split("\n")
                const isList = lines.every((l) => l.trim().startsWith("- "))
                if (isList)
                    return (
                        <ul key={i} className="list-disc pl-5 space-y-1 marker:text-muted-foreground">
                            {lines.map((l, j) => (
                                <li key={j}>{inline(l.trim().slice(2))}</li>
                            ))}
                        </ul>
                    )
                const head = lines.filter((l) => !l.trim().startsWith("- "))
                const items = lines.filter((l) => l.trim().startsWith("- "))
                return (
                    <div key={i} className="space-y-1">
                        {head.map((l, j) => (
                            <p key={j}>{inline(l)}</p>
                        ))}
                        {items.length > 0 && (
                            <ul className="list-disc pl-5 space-y-1 marker:text-muted-foreground">
                                {items.map((l, j) => (
                                    <li key={j}>{inline(l.trim().slice(2))}</li>
                                ))}
                            </ul>
                        )}
                    </div>
                )
            })}
        </div>
    )
}

/* ---------- kutish paytidagi jonli holat («O'ylayapman… 12s») ---------- */
// Neytral so'zlar — aniq ish haqida da'vo qilmaydi (haqiqiy qadam kelgach o'sha ko'rsatiladi)
const THINKING_WORDS = ["O'ylayapman", "Tekshiryapman", "Tayyorlayapman", "Ko'rib chiqyapman", "Mulohaza qilyapman"]

/** Hisoblagich boshlanishi: yangi xabar — shu brauzerda ko'ringan payt (0s dan); eski xabar (sahifa qayta
 *  ochilgan) — server vaqti, lekin kompyuter soati farqi sabab manfiy/katta bo'lib ketmasin. */
const useStartTime = (since?: string) => {
    const [mounted] = useState(() => Date.now())
    return useMemo(() => {
        const created = since ? new Date(since).getTime() : NaN
        if (!Number.isFinite(created) || Math.abs(mounted - created) < 120_000) return mounted
        return Math.min(created, mounted)
    }, [since, mounted])
}

const useSeconds = (since?: string) => {
    const start = useStartTime(since)
    const [now, setNow] = useState(Date.now())
    useEffect(() => {
        const t = setInterval(() => setNow(Date.now()), 1000)
        return () => clearInterval(t)
    }, [])
    return Math.max(0, Math.floor((now - start) / 1000))
}

export const ThinkingLabel = ({ since, label }: { since?: string; label?: string }) => {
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
export const Steps = ({ steps, live, since }: { steps: ToolStep[]; live?: boolean; since?: string }) => {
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
export const Table = ({ table }: { table: TablePart }) => (
    <div className="overflow-hidden rounded-lg border border-border">
        <div className="overflow-x-auto">
            <table className="w-full text-sm">
                <thead className="bg-muted/50">
                    <tr>
                        {table.columns.map((c, ci) => (
                            <th
                                key={c}
                                className={cn(
                                    "whitespace-nowrap px-3 py-2 text-left font-medium text-muted-foreground",
                                    typeof table.rows[0]?.[ci] === "number" && "text-right",
                                )}
                            >
                                {c}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {table.rows.map((r, i) => (
                        <tr key={i} className="border-t border-border/60">
                            {r.map((v, j) => (
                                <td
                                    key={j}
                                    className={cn(
                                        "whitespace-nowrap px-3 py-2 tabular-nums",
                                        typeof v === "number" && "text-right",
                                    )}
                                >
                                    {v}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
        {table.caption && (
            <div className="border-t border-border/60 bg-muted/30 px-3 py-1.5 text-xs text-muted-foreground">
                {table.caption}
            </div>
        )}
    </div>
)

/* ---------- fayl ---------- */
export const fmtSize = (n: number) =>
    n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`

export const FileIcon = ({ kind, className }: { kind: Attachment["kind"]; className?: string }) =>
    kind === "excel" ? <FileSpreadsheet className={cn("text-emerald-600", className)} />
    : kind === "image" ? <ImageIcon className={cn("text-sky-600", className)} />
    : kind === "audio" ? <Mic className={cn("text-violet-600", className)} />
    : <FileText className={cn("text-rose-600", className)} />

export const FileCard = ({
    file,
    onRemove,
    onDownload,
}: {
    file: Attachment
    onRemove?: () => void
    onDownload?: () => void
}) => (
    <div
        className={cn(
            "relative inline-flex max-w-xs items-center gap-2.5 overflow-hidden rounded-lg border border-border bg-card px-3 py-2",
            file.uploading && "border-primary/40",
        )}
    >
        {file.preview ?
            <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-md bg-muted">
                <img src={file.preview} alt="" className={cn("h-full w-full object-cover", file.uploading && "opacity-50")} />
                {file.uploading && <Loader2 className="absolute inset-0 m-auto h-4 w-4 animate-spin text-primary" />}
            </div>
        : file.uploading ?
            <Loader2 className="h-5 w-5 shrink-0 animate-spin text-primary" />
        :   <FileIcon kind={file.kind} className="h-5 w-5 shrink-0" />}
        <div className="min-w-0">
            <div className="truncate text-sm font-medium">{file.name}</div>
            <div className="text-xs text-muted-foreground">
                {file.uploading ? `Yuklanmoqda… ${file.progress ?? 0}%` : fmtSize(file.size)}
            </div>
        </div>
        {file.uploading && (
            <div className="absolute inset-x-0 bottom-0 h-0.5 bg-primary/15">
                <div className="h-full bg-primary transition-[width] duration-200" style={{ width: `${file.progress ?? 0}%` }} />
            </div>
        )}
        {onRemove ?
            <button
                type="button"
                onClick={onRemove}
                className="ml-1 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Olib tashlash"
            >
                <X className="h-4 w-4" />
            </button>
        : file.expired ?
            <span className="ml-1 text-xs text-muted-foreground">Muddati tugagan</span>
        :   <Button size="sm" variant="outline" className="ml-1 h-7 px-2 text-xs" onClick={onDownload}>
                Yuklab olish
            </Button>
        }
    </div>
)

/* ---------- ruxsat yo'q ---------- */
export const Denied = ({ text, permission }: { text: string; permission: string }) => (
    <div className="flex gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
        <div className="space-y-1">
            <RichText text={text} />
            {/* texnik ruxsat kodi xodimga ko'rsatilmaydi */}
            {permission && !/[-_/]/.test(permission) && (
                <div className="text-xs text-muted-foreground">Kerakli ruxsat: {permission}</div>
            )}
        </div>
    </div>
)

/* ---------- o'zgarishni tasdiqlash kartochkasi ---------- */
export const ProposalCard = ({
    proposal,
    onAction,
}: {
    proposal: ActionProposal
    onAction: (action: "approve" | "reject" | "undo") => void
}) => {
    const [confirmDanger, setConfirmDanger] = useState(false)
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
                            <Button size="sm" variant="ghost" onClick={() => onAction("reject")}>
                                Bekor qilish
                            </Button>
                            <Button
                                size="sm"
                                variant={proposal.danger ? "destructive" : "default"}
                                onClick={() => (proposal.danger ? setConfirmDanger(true) : onAction("approve"))}
                            >
                                <Check className="h-4 w-4" /> Tasdiqlash
                            </Button>
                        </>
                    )}
                    {s === "pending" && confirmDanger && (
                        <>
                            <span className="self-center text-sm text-destructive">Rostdan o'chirilsinmi?</span>
                            <Button size="sm" variant="ghost" onClick={() => setConfirmDanger(false)}>
                                Yo'q
                            </Button>
                            <Button size="sm" variant="destructive" onClick={() => onAction("approve")}>
                                Ha, o'chirish
                            </Button>
                        </>
                    )}
                    {s === "approved" && proposal.can_undo !== false && (
                        <Button size="sm" variant="outline" onClick={() => onAction("undo")}>
                            <RotateCcw className="h-4 w-4" /> Qaytarish
                        </Button>
                    )}
                </div>
            </div>
        </div>
    )
}

const StatusBadge = ({ status }: { status: ActionProposal["status"] }) => {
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


/* ---------- grafik (AI javobidagi) ---------- */
const CHART_COLORS = [1, 2, 3, 4, 5].map((i) => `hsl(var(--chart-${i}))`)

const fmtNum = (v: number | null | undefined) => {
    if (v === null || v === undefined || Number.isNaN(v)) return "—"
    const a = Math.abs(v)
    if (a >= 1_000_000_000) return `${(v / 1_000_000_000).toFixed(1).replace(/\.0$/, "")} mlrd`
    if (a >= 1_000_000) return `${(v / 1_000_000).toFixed(1).replace(/\.0$/, "")} mln`
    if (a >= 10_000) return `${Math.round(v / 1000)} ming`
    return v.toLocaleString("ru-RU").replace(/,/g, " ")
}

export const Chart = ({ chart }: { chart: ChartPart }) => {
    const data = useMemo(
        () =>
            chart.labels.map((label, i) => {
                const row: Record<string, string | number | null> = { label }
                chart.series.forEach((s, k) => (row[`s${k}`] = s.values[i] ?? null))
                return row
            }),
        [chart],
    )
    const unit = chart.unit ? ` ${chart.unit}` : ""
    const tip = (v: any) => `${fmtNum(typeof v === "number" ? v : Number(v))}${unit}`
    const many = chart.labels.length > 6
    const axis = { fontSize: 12, fill: "hsl(var(--muted-foreground))" }
    return (
        <div className="rounded-xl border border-border bg-card p-3">
            {chart.title && (
                <div className="mb-2 text-sm font-medium">
                    {chart.title}
                    {chart.unit && <span className="ml-1 font-normal text-muted-foreground">({chart.unit})</span>}
                </div>
            )}
            <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                    {chart.kind === "pie" ?
                        <PieChart>
                            <Pie
                                data={data}
                                dataKey="s0"
                                nameKey="label"
                                outerRadius="75%"
                                label={(e: any) => `${e.label}: ${fmtNum(e.value)}`}
                                isAnimationActive={false}
                            >
                                {data.map((_, i) => (
                                    <Cell key={i} fill={`hsl(var(--chart-${(i % 10) + 1}))`} />
                                ))}
                            </Pie>
                            <Tooltip formatter={tip} />
                        </PieChart>
                    : chart.kind === "line" ?
                        <LineChart data={data} margin={{ top: 8, right: 12, left: 4, bottom: many ? 40 : 8 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis dataKey="label" tick={axis} angle={many ? -35 : 0} textAnchor={many ? "end" : "middle"} interval={0} />
                            <YAxis tick={axis} tickFormatter={(v) => fmtNum(v)} width={64} />
                            <Tooltip formatter={tip} />
                            {chart.series.length > 1 && <Legend />}
                            {chart.series.map((s, k) => (
                                <Line
                                    key={k}
                                    type="monotone"
                                    dataKey={`s${k}`}
                                    name={s.name}
                                    stroke={CHART_COLORS[k % 5]}
                                    strokeWidth={2}
                                    dot={{ r: 3 }}
                                    connectNulls
                                    isAnimationActive={false}
                                />
                            ))}
                        </LineChart>
                    :   <BarChart data={data} margin={{ top: 8, right: 12, left: 4, bottom: many ? 40 : 8 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis dataKey="label" tick={axis} angle={many ? -35 : 0} textAnchor={many ? "end" : "middle"} interval={0} />
                            <YAxis tick={axis} tickFormatter={(v) => fmtNum(v)} width={64} />
                            <Tooltip formatter={tip} cursor={{ fill: "hsl(var(--muted))" }} />
                            {chart.series.length > 1 && <Legend />}
                            {chart.series.map((s, k) => (
                                <Bar key={k} dataKey={`s${k}`} name={s.name} fill={CHART_COLORS[k % 5]} radius={[4, 4, 0, 0]} isAnimationActive={false} />
                            ))}
                        </BarChart>
                    }
                </ResponsiveContainer>
            </div>
        </div>
    )
}

/* ---------- tayyor keyingi savollar (javob ostida) ---------- */
export const SuggestionChips = ({
    items,
    onPick,
    disabled,
}: {
    items: string[]
    onPick: (text: string) => void
    disabled?: boolean
}) => (
    <div className="flex flex-col items-start gap-1.5">
        {items.map((q) => (
            <button
                key={q}
                type="button"
                disabled={disabled}
                onClick={() => onPick(q)}
                className="flex max-w-full items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-left text-sm transition-colors hover:border-primary/40 hover:bg-primary/5 disabled:pointer-events-none disabled:opacity-50"
            >
                <MessageCircleQuestion className="h-3.5 w-3.5 shrink-0 text-primary" />
                <span className="truncate">{q}</span>
            </button>
        ))}
    </div>
)
