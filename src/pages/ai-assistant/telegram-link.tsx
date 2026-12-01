import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { AI_TG_LINKS, AI_TG_LINK_CODE } from "@/constants/api-endpoints"
import { useHasAction } from "@/constants/useUser"
import { useDelete } from "@/hooks/useDelete"
import { useGet } from "@/hooks/useGet"
import { usePost } from "@/hooks/usePost"
import { useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"
import { Copy, ExternalLink, Loader2, Send, Unlink } from "lucide-react"
import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"

type LinkCode = { code: string; url: string; expires_at: string; bot_username: string }
type TgLink = { id: number; tg_username: string | null; created_at: string; last_used_at: string | null }

const fmt = (iso?: string | null) => (iso ? format(new Date(iso), "dd.MM.yyyy HH:mm") : "—")

/** Kod amal qilish muddatigacha qolgan soniyalar */
const useCountdown = (expiresAt?: string) => {
    const calc = () => (expiresAt ? Math.max(0, Math.round((new Date(expiresAt).getTime() - Date.now()) / 1000)) : 0)
    const [left, setLeft] = useState(calc)
    useEffect(() => {
        setLeft(calc())
        if (!expiresAt) return
        const id = setInterval(() => setLeft(calc()), 1000)
        return () => clearInterval(id)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [expiresAt])
    return left
}

export function TelegramLink() {
    const { t } = useTranslation()
    const qc = useQueryClient()
    const [open, setOpen] = useState(false)
    const [code, setCode] = useState<LinkCode | null>(null)
    const canUse = useHasAction("ai_assistant_view")
    const left = useCountdown(code?.expires_at)
    const active = !!code && left > 0

    const { data: links = [], isLoading } = useGet<TgLink[]>(AI_TG_LINKS, {
        enabled: open,
        options: {
            staleTime: 0,
            // kod ko'rsatilgan paytda bog'lanish bo'lganini bilish uchun
            refetchInterval: active ? 4000 : false,
        },
    })
    const refetchLinks = () => qc.invalidateQueries({ queryKey: [AI_TG_LINKS] })

    const create = usePost<object, LinkCode>({
        onSuccess: (data) => {
            setCode(data)
            // Tugma bosilganda botga havola ochiladi (brauzer bloklasa — dialogdagi «Ochish» tugmasi qoladi)
            window.open(data.url, "_blank", "noopener,noreferrer")
        },
        onError: (e) => {
            const status = e?.response?.status
            if (status === 503) toast.error(t("ai.tg.err_unconfigured"))
            else if (status === 403) toast.error(t("ai.tg.err_forbidden"))
            else toast.error(e?.response?.data?.detail || t("ai.error"))
        },
    })
    const unlink = useDelete({
        onSuccess: () => {
            toast.success(t("ai.tg.unlinked"))
            refetchLinks()
        },
        onError: (e) => toast.error(e?.response?.data?.detail || t("ai.error")),
    })

    // yangi bog'lanish paydo bo'lsa — kodni yashiramiz
    const linkCount = links.length
    const [seen, setSeen] = useState(linkCount)
    useEffect(() => {
        if (linkCount > seen && code) setCode(null)
        setSeen(linkCount)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [linkCount])

    const copy = (text: string) => {
        navigator.clipboard.writeText(text)
        toast.success(t("ai.tg.copied"))
    }
    const mm = String(Math.floor(left / 60)).padStart(2, "0")
    const ss = String(left % 60).padStart(2, "0")

    // Faqat AI ruxsati bor xodimga ko'rinadi
    if (!canUse) return null

    return (
        <>
            <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setOpen(true)}>
                <Send className="h-4 w-4" />
                <span className="hidden sm:inline">{t("ai.tg.button")}</span>
            </Button>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>{t("ai.tg.button")}</DialogTitle>
                        <DialogDescription>{t("ai.tg.hint")}</DialogDescription>
                    </DialogHeader>

                    {active && code ?
                        <div className="space-y-3 rounded-lg border bg-muted/30 p-3">
                            <div className="flex items-center justify-between gap-2">
                                <div className="font-mono text-2xl font-semibold tracking-widest">{code.code}</div>
                                <Button size="icon" variant="ghost" onClick={() => copy(code.code)} title={t("ai.tg.copy")}>
                                    <Copy className="h-4 w-4" />
                                </Button>
                            </div>
                            <div className="text-xs text-muted-foreground">
                                {t("ai.tg.expires_in")}: <span className="tabular-nums font-medium">{mm}:{ss}</span>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {/* asChild emas: Button ichida qo'shimcha bola bo'lgani uchun Slot xato berardi (sahifa qulardi) */}
                                <Button
                                    size="sm"
                                    className="gap-1.5"
                                    onClick={() => window.open(code.url, "_blank", "noopener,noreferrer")}
                                >
                                    <ExternalLink className="h-4 w-4" /> {t("ai.tg.open")} @{code.bot_username}
                                </Button>
                                <Button size="sm" variant="outline" className="gap-1.5" onClick={() => copy(code.url)}>
                                    <Copy className="h-4 w-4" /> {t("ai.tg.copy_link")}
                                </Button>
                            </div>
                            <div className="break-all text-xs text-muted-foreground">{code.url}</div>
                        </div>
                    :   <div className="space-y-2">
                            {code && <div className="text-sm text-destructive">{t("ai.tg.expired")}</div>}
                            <Button className="gap-1.5" disabled={create.isPending} onClick={() => create.mutate(AI_TG_LINK_CODE, {})}>
                                {create.isPending ?
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                :   <Send className="h-4 w-4" />}
                                {t("ai.tg.get_code")}
                            </Button>
                        </div>
                    }

                    <div className="space-y-2">
                        <div className="text-sm font-medium">{t("ai.tg.linked")}</div>
                        {isLoading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
                        {!isLoading && links.length === 0 && (
                            <div className="text-sm text-muted-foreground">{t("ai.tg.empty")}</div>
                        )}
                        {links.map((l) => (
                            <div key={l.id} className="flex items-center gap-2 rounded-md border p-2 text-sm">
                                <div className="min-w-0 flex-1">
                                    <div className="truncate font-medium">{l.tg_username ? `@${l.tg_username}` : `#${l.id}`}</div>
                                    <div className="text-xs text-muted-foreground">
                                        {t("ai.tg.linked_at")}: {fmt(l.created_at)} · {t("ai.tg.last_used")}: {fmt(l.last_used_at)}
                                    </div>
                                </div>
                                <Button
                                    size="icon"
                                    variant="ghost"
                                    className="text-muted-foreground hover:text-destructive"
                                    disabled={unlink.isPending}
                                    title={t("ai.tg.unlink")}
                                    onClick={() => unlink.mutate(`${AI_TG_LINKS}/${l.id}`)}
                                >
                                    <Unlink className="h-4 w-4" />
                                </Button>
                            </div>
                        ))}
                    </div>
                </DialogContent>
            </Dialog>
        </>
    )
}
