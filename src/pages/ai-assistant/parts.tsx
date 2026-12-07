import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { FileSpreadsheet, FileText, Image as ImageIcon, Loader2, Lock, Mic, X } from "lucide-react"
import type { Attachment, TablePart } from "./types"
import { RichText } from "./parts-rich"

export { RichText } from "./parts-rich"
export { ThinkingLabel, Steps } from "./parts-steps"
export { ProposalCard, FeatureCard } from "./parts-cards"
/* ---------- oddiy markdown: **qalin**, «- » ro'yxat, bo'sh qator = paragraf ---------- */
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

export const FileIcon = ({ kind, className }: { kind: Attachment["kind"]; className?: string | undefined }) =>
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
    onRemove?: (() => void) | undefined
    onDownload?: (() => void) | undefined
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
