import { Button } from "@/components/ui/button"
import { useUser } from "@/constants/useUser"
import { cn } from "@/lib/utils"
import {
    AlertTriangle,
    ArrowUp,
    Bot,
    Copy,
    MessageSquarePlus,
    PanelLeft,
    Pencil,
    Paperclip,
    Search,
    ShieldCheck,
    Square,
    ThumbsDown,
    ThumbsUp,
    Trash2,
} from "lucide-react"
import { KeyboardEvent, useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { apiSource as source, uid } from "./api"
import {
    Chart,
    Denied,
    FeatureCard,
    FileCard,
    ProposalCard,
    RichText,
    Steps,
    SuggestionChips,
    Table,
    ThinkingLabel,
} from "./parts"
import { TelegramLink } from "./telegram-link"
import { VoiceButton } from "./voice-button"
import type { ActionProposal, Attachment, ChatMessage, Conversation } from "./types"

/** Boshlang'ich tayyor savollar — xodimning ruxsati bor bo'limlar bo'yicha (keys: birortasi bo'lsa yetarli). */
const STARTER_POOL: { title: string; text: string; keys: string[] }[] = [
    { title: "Bo'sh mashinalar", text: "Hozir qaysi mashinalar bo'sh turibdi va qancha vaqtdan beri?", keys: ["manager_vehicles_view", "monitoring_view"] },
    { title: "Yo'ldagi mashinalar", text: "Hozir yo'lda qaysi mashinalar bor, qayerga ketyapti?", keys: ["manager_vehicles_view", "monitoring_view"] },
    { title: "GPS muammolari", text: "Qaysi mashinalarda GPS signal yo'q yoki uzoq vaqtdan beri o'chiq?", keys: ["monitoring_view"] },
    { title: "Me'yordan oshgan reyslar", text: "Shu oy yo'nalish me'yoridan ko'p yurgan reyslarni ko'rsat", keys: ["route_norms_view"] },
    { title: "Bugungi kassa", text: "Bugun kassada qancha kirim va chiqim bo'ldi?", keys: ["manager_cashflow_view", "kassa_cashier_view", "kassa_payer_view"] },
    { title: "Eng foydali mashinalar", text: "Shu oy eng ko'p foyda qilgan 10 ta mashinani grafikda ko'rsat", keys: ["financial_result_view"] },
    { title: "Oylar bo'yicha foyda", text: "Oxirgi 3 oyda oylar bo'yicha tushum va xarajatni grafikda ko'rsat", keys: ["financial_result_view", "finance_view"] },
    { title: "Tejamkor haydovchilar", text: "Shu oy 100 km ga eng kam yoqilg'i sarflagan haydovchilar reytingi", keys: ["hr_drivers_view"] },
    { title: "Haydovchilar reytingi", text: "Shu oy eng ko'p reys qilgan va eng ko'p tushum keltirgan haydovchilar", keys: ["hr_drivers_view"] },
    { title: "Texnik ko'rik", text: "Qaysi mashinalarning texnik ko'rigi yoki hujjati yaqinda tugaydi?", keys: ["manager_tech_check_view", "tech_base_view"] },
    { title: "Ombor qoldig'i", text: "Omborda qaysi ehtiyot qismlar kam qoldi?", keys: ["warehouse_view"] },
    { title: "Bajarilgan reyslar", text: "Shu oy bajarilgan reyslarni firmalar bo'yicha jamlab ber", keys: ["accounting_view"] },
    { title: "Taklif berish", text: "Tizimda bir narsani yaxshilashni taklif qilmoqchiman", keys: [] },
]

const pickStarters = (allowed: (keys: string[]) => boolean, seed: number) => {
    const ok = STARTER_POOL.filter((s) => s.keys.length > 0 && allowed(s.keys))
    const shuffled = ok
        .map((s, i) => ({ s, r: Math.sin(seed * 9301 + i * 49297) }))
        .sort((a, b) => a.r - b.r)
        .map((x) => x.s)
    const out = shuffled.slice(0, 3)
    out.push(STARTER_POOL[STARTER_POOL.length - 1])
    return out
}

const groupLabel = (iso: string) => {
    const d = new Date(iso)
    const today = new Date()
    const diff = Math.floor((today.setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 86400000)
    return diff <= 0 ? "Bugun" : diff === 1 ? "Kecha" : diff < 7 ? "Shu hafta" : "Avvalroq"
}

const errText = (e: any) => e?.response?.data?.detail || "Xatolik yuz berdi"

export default function AiAssistant() {
    const { data: user } = useUser()
    const firstName = user?.first_name || ""
    const [starterSeed, setStarterSeed] = useState(() => Date.now() % 1000)
    const starters = useMemo(() => {
        const actions: string[] = Array.isArray(user?.actions) ? (user?.actions as string[]) : []
        const allowed = (keys: string[]) => !!user?.is_superuser || keys.some((k) => actions.includes(k))
        return pickStarters(allowed, starterSeed)
    }, [user, starterSeed])
    const [convs, setConvs] = useState<Conversation[]>([])
    const [activeId, setActiveId] = useState<string | null>(null)
    const [query, setQuery] = useState("")
    const [input, setInput] = useState("")
    const [files, setFiles] = useState<Attachment[]>([])
    const [uploading, setUploading] = useState(0)
    const [busy, setBusy] = useState(false)
    const [listOpen, setListOpen] = useState(() => typeof window === "undefined" || window.innerWidth >= 768)
    const [dragging, setDragging] = useState(false)

    const cancelRef = useRef({ cancelled: false })
    const pendingIdRef = useRef<string | null>(null)
    const scrollRef = useRef<HTMLDivElement>(null)
    const fileRef = useRef<HTMLInputElement>(null)
    const taRef = useRef<HTMLTextAreaElement>(null)

    const active = convs.find((c) => c.id === activeId) ?? null
    const lastAssistantId = active?.messages.length ? active.messages[active.messages.length - 1].id : null

    useEffect(() => {
        source
            .list()
            .then((list) => setConvs(list.map((c) => ({ ...c, messages: [] }))))
            .catch((e) => toast.error(errText(e)))
    }, [])

    useEffect(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" })
    }, [active?.messages])

    useEffect(() => {
        const ta = taRef.current
        if (!ta) return
        ta.style.height = "auto"
        ta.style.height = Math.min(ta.scrollHeight, 200) + "px"
    }, [input])

    const grouped = useMemo(() => {
        const list = convs
            .filter((c) => c.title.toLowerCase().includes(query.toLowerCase()))
            .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        const out: [string, Conversation[]][] = []
        for (const c of list) {
            const g = groupLabel(c.updatedAt)
            const last = out[out.length - 1]
            if (last && last[0] === g) last[1].push(c)
            else out.push([g, [c]])
        }
        return out
    }, [convs, query])

    const patchConv = (id: string, fn: (c: Conversation) => Conversation) =>
        setConvs((prev) => prev.map((c) => (c.id === id ? fn(c) : c)))

    const upsertMessage = (convId: string, msg: ChatMessage) =>
        patchConv(convId, (c) => {
            const i = c.messages.findIndex((m) => m.id === msg.id)
            const messages = [...c.messages]
            if (i >= 0) messages[i] = msg
            else messages.push(msg)
            return { ...c, messages, updatedAt: new Date().toISOString() }
        })

    const openConv = async (id: string) => {
        setActiveId(id)
        try {
            const messages = await source.messages(id)
            patchConv(id, (c) => ({ ...c, messages }))
            // Xodim javobni kutmasdan boshqa bo'limga o'tib qaytgan bo'lsa — kuzatishni davom ettiramiz
            const pending = messages.find((m) => m.role === "assistant" && m.pending)
            if (pending && !busy) {
                setBusy(true)
                pendingIdRef.current = pending.id
                cancelRef.current = { cancelled: false }
                source
                    .follow(id, pending.id, (m) => upsertMessage(id, m), cancelRef.current)
                    .catch(() => {})
                    .finally(() => {
                        pendingIdRef.current = null
                        setBusy(false)
                    })
            }
        } catch (e) {
            toast.error(errText(e))
        }
    }

    const uploadsRef = useRef(new Map<string, AbortController>())

    const removeFile = (id: Attachment["id"]) => {
        const key = String(id)
        uploadsRef.current.get(key)?.abort() // yuklanayotgan bo'lsa — to'xtatiladi
        setFiles((p) => {
            const f = p.find((x) => String(x.id) === key)
            if (f?.preview) URL.revokeObjectURL(f.preview)
            return p.filter((x) => String(x.id) !== key)
        })
    }

    const addFiles = (list: FileList | File[]) => {
        const arr = Array.from(list).slice(0, Math.max(0, 5 - files.length))
        const tooBig = arr.find((f) => f.size > 20 * 1024 * 1024)
        if (tooBig) return toast.error(tooBig.name + " — 20 MB dan katta")
        // karta DARHOL chiqadi (Ctrl+V, tanlash, sudrab tashlash) — yuklanish fonda, foizi bilan
        const local = arr.map((f, i) => {
            const name = f.name && f.name !== "image.png" ? f.name : `rasm-${new Date().toLocaleTimeString("uz").replace(/:/g, "-")}${i ? "-" + i : ""}.png`
            const kind: Attachment["kind"] =
                /\.(xlsx?|csv)$/i.test(name) ? "excel"
                : /\.pdf$/i.test(name) ? "pdf"
                : f.type.startsWith("image/") ? "image"
                : "file"
            return {
                file: name === f.name ? f : new File([f], name, { type: f.type }),
                att: {
                    id: uid("up"),
                    name,
                    size: f.size,
                    kind,
                    uploading: true,
                    progress: 0,
                    preview: kind === "image" ? URL.createObjectURL(f) : undefined,
                } as Attachment,
            }
        })
        setFiles((prev) => [...prev, ...local.map((l) => l.att)].slice(0, 5))
        setUploading((n) => n + local.length)
        local.forEach(async ({ file, att }) => {
            const key = String(att.id)
            const ctrl = new AbortController()
            uploadsRef.current.set(key, ctrl)
            const patch = (p: Partial<Attachment>) =>
                setFiles((prev) => prev.map((x) => (String(x.id) === key ? { ...x, ...p } : x)))
            try {
                const saved = await source.upload(file, (pct) => patch({ progress: pct }), ctrl.signal)
                patch({ ...saved, uploading: false, progress: 100 })
            } catch (e) {
                if (!ctrl.signal.aborted) {
                    toast.error(att.name + ": " + errText(e))
                    removeFile(key)
                }
            } finally {
                uploadsRef.current.delete(key)
                setUploading((n) => n - 1)
            }
        })
    }

    // Sahifaning ISTALGAN joyida Ctrl+V: fayl/rasm → karta darhol; matn → yozish maydoniga (kursor oxirida)
    const addFilesRef = useRef(addFiles)
    addFilesRef.current = addFiles
    useEffect(() => {
        const onPaste = (e: ClipboardEvent) => {
            const t = e.target as HTMLElement | null
            if (t && (t.closest("input, textarea, select, [contenteditable='true']") || t.isContentEditable)) return
            if (!e.clipboardData) return
            if (e.clipboardData.files.length) {
                e.preventDefault()
                addFilesRef.current(e.clipboardData.files)
                taRef.current?.focus()
                return
            }
            const text = e.clipboardData.getData("text")
            if (!text) return
            e.preventDefault()
            setInput((prev) => prev + text)
            requestAnimationFrame(() => {
                const ta = taRef.current
                if (!ta) return
                ta.focus()
                ta.setSelectionRange(ta.value.length, ta.value.length)
            })
        }
        window.addEventListener("paste", onPaste)
        return () => window.removeEventListener("paste", onPaste)
    }, [])

    const send = async (textArg?: string, filesArg?: Attachment[]) => {
        const text = (textArg ?? input).trim()
        const sentFiles = filesArg ?? files
        if ((!text && !sentFiles.length) || busy || (!filesArg && uploading)) return
        let convId = activeId
        setInput("")
        setFiles([])
        setBusy(true)
        cancelRef.current = { cancelled: false }
        try {
            await source.send(
                convId,
                text,
                sentFiles,
                (c) => {
                    if (!convId) {
                        convId = c.id
                        setConvs((prev) => [{ ...c, messages: [] }, ...prev.filter((x) => x.id !== c.id)])
                        setActiveId(c.id)
                    }
                },
                (m) => {
                    if (m.role === "assistant" && m.pending) pendingIdRef.current = m.id
                    upsertMessage(convId!, m)
                },
                cancelRef.current,
            )
        } catch (e) {
            toast.error(errText(e))
            if (!textArg) setInput(text)
        } finally {
            pendingIdRef.current = null
            setBusy(false)
        }
    }

    // 🎙 diktovka: ovoz → matn YOZISH MAYDONIGA (darrov yuborilmaydi — xodim tahrirlab o'zi yuboradi)
    const [voiceUploading, setVoiceUploading] = useState(false)
    const dictate = async (file: File) => {
        setVoiceUploading(true)
        try {
            const saved = await source.upload(file)
            const text = (await source.transcribe(saved.id)).trim()
            if (!text) return toast("Ovozdan matn chiqmadi — aniqroq gapirib qayta urinib ko'ring")
            setInput((prev) => (prev.trim() ? prev.replace(/\s+$/, "") + " " + text : text))
            requestAnimationFrame(() => {
                const ta = taRef.current
                if (!ta) return
                ta.focus()
                ta.setSelectionRange(ta.value.length, ta.value.length)
            })
        } catch (e) {
            toast.error(e instanceof Error && !(e as any).response ? e.message : "Ovozni matnga aylantirib bo'lmadi: " + errText(e))
        } finally {
            setVoiceUploading(false)
        }
    }

    const stop = () => {
        cancelRef.current.cancelled = true
        const id = pendingIdRef.current
        if (id && activeId) {
            source.cancel(id).catch(() => {})
            patchConv(activeId, (c) => ({
                ...c,
                messages: c.messages.map((m) => (m.id === id ? { ...m, pending: false } : m)),
            }))
        }
        setBusy(false)
    }

    const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault()
            send()
        }
    }

    const setPartState = (msgId: string, partIndex: number, patch: (p: any) => any) => {
        if (!active) return
        patchConv(active.id, (c) => ({
            ...c,
            messages: c.messages.map((m) =>
                m.id !== msgId ? m : { ...m, parts: m.parts.map((p, i) => (i === partIndex ? patch(p) : p)) },
            ),
        }))
    }

    const onProposal = async (
        msgId: string,
        i: number,
        prop: ActionProposal,
        action: "approve" | "reject" | "undo",
    ) => {
        try {
            const res = await source.proposal(prop.id, action)
            setPartState(msgId, i, (p) => ({ ...p, proposal: { ...p.proposal, ...res } }))
            if (res.status === "approved" && action === "approve") toast.success("Saqlandi — sizning nomingizdan")
            if (res.status === "undone") toast("O'zgarish qaytarildi")
            if (res.status === "stale") toast.error("Ma'lumot boshqa birov tomonidan o'zgargan — qaytadan so'rang")
            if (res.status === "failed") toast.error(res.error || "Bajarilmadi — ruxsat yo'q yoki xato")
        } catch (e) {
            toast.error(errText(e))
        }
    }

    const onFeature = async (msgId: string, i: number, id: string) => {
        try {
            const res = await source.sendFeature(id)
            setPartState(msgId, i, (p) => ({ ...p, feature: { ...p.feature, ...res } }))
            toast.success("Taklif IMB TECH guruhiga yuborildi")
        } catch (e) {
            toast.error(errText(e))
        }
    }

    const onFeedback = (msgId: string, v: "up" | "down") => {
        if (!active) return
        const cur = active.messages.find((m) => m.id === msgId)?.feedback
        const next = cur === v ? undefined : v
        patchConv(active.id, (c) => ({
            ...c,
            messages: c.messages.map((m) => (m.id === msgId ? { ...m, feedback: next } : m)),
        }))
        source.feedback(msgId, next || "").catch(() => {})
    }

    const onShortcoming = (msgId: string) => {
        source
            .shortcoming(msgId)
            .then(() => toast("Kamchilik suhbat havolasi bilan jamoaga yuborildi"))
            .catch((e) => toast.error(errText(e)))
    }

    const removeConv = async (id: string) => {
        try {
            await source.remove(id)
            setConvs((prev) => prev.filter((c) => c.id !== id))
            if (activeId === id) setActiveId(null)
        } catch (e) {
            toast.error(errText(e))
        }
    }

    const download = (f: Attachment) => {
        source.download(f).catch((e) => toast.error(errText(e)))
    }

    const newChat = () => {
        if (busy) stop()
        setActiveId(null)
        setInput("")
        setFiles([])
        setStarterSeed((x) => x + 1)
        setTimeout(() => taRef.current?.focus(), 0)
    }
    const composer = (
        <div
            className={cn(
                "rounded-2xl border bg-card shadow-sm transition-colors focus-within:border-primary/50",
                dragging ? "border-primary border-dashed bg-primary/5" : "border-border",
            )}
            onDragOver={(e) => {
                e.preventDefault()
                setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
                e.preventDefault()
                setDragging(false)
                if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files)
            }}
        >
            {files.length > 0 && (
                <div className="flex flex-wrap gap-2 px-3 pt-3">
                    {files.map((f) => (
                        <FileCard key={f.id} file={f} onRemove={() => removeFile(f.id)} />
                    ))}
                </div>
            )}
            <textarea
                ref={taRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKey}
                onPaste={(e) => {
                    if (e.clipboardData.files.length) {
                        e.preventDefault()
                        addFiles(e.clipboardData.files)
                    }
                }}
                placeholder={dragging ? "Faylni shu yerga tashlang" : voiceUploading ? "🎙 Ovoz matnga aylantirilmoqda…" : "Savol yozing, 🎙 gapiring yoki fayl tashlang…"}
                className="block w-full resize-none bg-transparent px-4 pb-2 pt-3.5 text-[15px] outline-none placeholder:text-muted-foreground"
            />
            <div className="flex items-center justify-between px-2 pb-2">
                <div className="flex items-center gap-1">
                    <input
                        ref={fileRef}
                        type="file"
                        multiple
                        hidden
                        accept=".xlsx,.xls,.csv,.pdf,.png,.jpg,.jpeg,.webp"
                        onChange={(e) => {
                            if (e.target.files) addFiles(e.target.files)
                            e.target.value = ""
                        }}
                    />
                    <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-9 w-9 rounded-full text-muted-foreground"
                        onClick={() => fileRef.current?.click()}
                        title="Fayl biriktirish (Excel, PDF, rasm)"
                    >
                        <Paperclip className="h-[18px] w-[18px]" />
                    </Button>
                    <VoiceButton disabled={voiceUploading} busy={voiceUploading} onRecorded={dictate} />
                    <span className="hidden items-center gap-1 text-xs text-muted-foreground sm:flex">
                        <ShieldCheck className="h-3.5 w-3.5" /> Faqat sizning ruxsatlaringiz doirasida
                    </span>
                </div>
                {busy ?
                    <Button size="icon" variant="secondary" className="h-9 w-9 rounded-full" onClick={stop} title="To'xtatish">
                        <Square className="h-3.5 w-3.5 fill-current" />
                    </Button>
                :   <Button
                        size="icon"
                        className="h-9 w-9 rounded-full"
                        disabled={(!input.trim() && !files.length) || uploading > 0}
                        onClick={() => send()}
                        title="Yuborish (Enter)"
                    >
                        <ArrowUp className="h-[18px] w-[18px]" />
                    </Button>
                }
            </div>
        </div>
    )

    return (
        <div
            className={cn(
                "flex overflow-hidden border-t border-border bg-background",
                "-mx-4 -mb-10 -mt-4 h-[calc(100vh-64px)] min-h-[520px]",
            )}
        >
            {/* ---------- suhbatlar ro'yxati ---------- */}
            <aside
                className={cn(
                    "flex shrink-0 flex-col border-r border-border bg-muted/20 transition-[width] duration-200",
                    listOpen ? "w-[272px]" : "w-0 overflow-hidden border-r-0",
                )}
            >
                <div className="space-y-2 p-3">
                    <Button onClick={newChat} variant="outline" className="w-full justify-start gap-2 bg-card">
                        <MessageSquarePlus className="h-4 w-4" /> Yangi suhbat
                    </Button>
                    <div className="relative">
                        <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <input
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Qidirish"
                            className="h-9 w-full rounded-md border border-border bg-card pl-8 pr-2 text-sm outline-none focus:border-primary/50"
                        />
                    </div>
                </div>
                <nav className="flex-1 overflow-y-auto px-2 pb-3">
                    {grouped.map(([g, list]) => (
                        <div key={g} className="mb-2">
                            <div className="px-2 pb-1 pt-2 text-xs font-medium text-muted-foreground">{g}</div>
                            {list.map((c) => (
                                <div
                                    key={c.id}
                                    className={cn(
                                        "group flex items-center rounded-md text-sm",
                                        c.id === activeId ? "bg-primary/10 text-primary" : "hover:bg-muted",
                                    )}
                                >
                                    <button
                                        type="button"
                                        onClick={() => openConv(c.id)}
                                        className="min-w-0 flex-1 truncate px-2 py-2 text-left"
                                    >
                                        {c.title}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => removeConv(c.id)}
                                        className="mr-1 hidden rounded p-1 text-muted-foreground hover:bg-background hover:text-destructive group-hover:block"
                                        title="O'chirish"
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    ))}
                    {grouped.length === 0 && (
                        <div className="px-2 py-6 text-center text-sm text-muted-foreground">Suhbat topilmadi</div>
                    )}
                </nav>
            </aside>

            {/* ---------- chat ---------- */}
            <section className="flex min-w-0 flex-1 flex-col">
                <div className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-3">
                    <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-muted-foreground"
                        onClick={() => setListOpen((v) => !v)}
                        title="Suhbatlar ro'yxati"
                    >
                        <PanelLeft className="h-[18px] w-[18px]" />
                    </Button>
                    <div className="min-w-0 flex-1 truncate font-medium">{active?.title ?? "AI yordamchi"}</div>
                    {active && (
                        <Button size="sm" variant="ghost" className="gap-1.5 text-muted-foreground" onClick={newChat}>
                            <MessageSquarePlus className="h-4 w-4" /> Yangi
                        </Button>
                    )}
                    <TelegramLink />
                </div>

                {!active || active.messages.length === 0 ?
                    <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-8">
                        <div className="w-full max-w-[720px]">
                            <div className="mb-8 text-center">
                                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                                    <Bot className="h-6 w-6" />
                                </div>
                                <h1 className="text-2xl font-semibold tracking-tight">
                                    {firstName ? `Salom, ${firstName}! ` : ""}Nima yordam beray?
                                </h1>
                                <p className="mt-2 text-sm text-muted-foreground">
                                    Savol bering, fayl tashlang yoki ma'lumotni tuzatishni so'rang — hammasi sizning ruxsatlaringiz
                                    doirasida va sizning nomingizdan bajariladi.
                                </p>
                            </div>
                            {composer}
                            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                                {starters.map((s) => (
                                    <button
                                        key={s.title}
                                        type="button"
                                        onClick={() => send(s.text)}
                                        className="rounded-xl border border-border bg-card px-4 py-3 text-left transition-colors hover:border-primary/40 hover:bg-primary/5"
                                    >
                                        <div className="text-sm font-medium">{s.title}</div>
                                        <div className="mt-0.5 truncate text-sm text-muted-foreground">{s.text}</div>
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                :   <>
                        <div ref={scrollRef} className="flex-1 overflow-y-auto">
                            <div className="mx-auto w-full max-w-[760px] space-y-6 px-4 py-6">
                                {active.messages.map((m) =>
                                    m.role === "user" ?
                                        <div key={m.id} className="flex flex-col items-end gap-2">
                                            {m.attachments?.length ?
                                                <div className="flex flex-wrap justify-end gap-2">
                                                    {m.attachments.map((f) => (
                                                        <FileCard key={f.id} file={f} onDownload={() => download(f)} />
                                                    ))}
                                                </div>
                                            :   null}
                                            {m.parts.map((p, i) =>
                                                p.type === "text" ?
                                                    <div
                                                        key={i}
                                                        className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-[15px] text-primary-foreground selection:bg-white/40 selection:text-primary-foreground"
                                                    >
                                                        {p.text}
                                                    </div>
                                                :   null,
                                            )}
                                            {m.parts.some((p) => p.type === "text") && (
                                                <div className="flex items-center gap-0.5 text-muted-foreground">
                                                    <IconBtn
                                                        title="Nusxa olish"
                                                        onClick={() => {
                                                            const t = m.parts
                                                                .map((p) => (p.type === "text" ? p.text : ""))
                                                                .join("\n")
                                                            navigator.clipboard?.writeText(t)
                                                            toast("Nusxa olindi")
                                                        }}
                                                    >
                                                        <Copy className="h-3.5 w-3.5" />
                                                    </IconBtn>
                                                    <IconBtn
                                                        title="Tahrirlash — matn yozish maydoniga qaytadi"
                                                        onClick={() => {
                                                            const t = m.parts
                                                                .map((p) => (p.type === "text" ? p.text : ""))
                                                                .join("\n")
                                                            setInput(t)
                                                            setTimeout(() => {
                                                                taRef.current?.focus()
                                                                taRef.current?.setSelectionRange(t.length, t.length)
                                                            }, 0)
                                                        }}
                                                    >
                                                        <Pencil className="h-3.5 w-3.5" />
                                                    </IconBtn>
                                                </div>
                                            )}
                                        </div>
                                    :   <div key={m.id} className="flex gap-3">
                                            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                                                <Bot className="h-4 w-4" />
                                            </div>
                                            <div className="min-w-0 flex-1 space-y-3">
                                                {m.parts.map((p, i) => {
                                                    switch (p.type) {
                                                        case "text":
                                                            return <RichText key={i} text={p.text} />
                                                        case "steps":
                                                            return <Steps key={i} steps={p.steps} live={m.pending} since={m.createdAt} />
                                                        case "table":
                                                            return <Table key={i} table={p.table} />
                                                        case "file":
                                                            return <div key={i}><FileCard file={p.file} onDownload={() => download(p.file)} /></div>
                                                        case "denied":
                                                            return <Denied key={i} text={p.text} permission={p.permission} />
                                                        case "chart":
                                                            return <Chart key={i} chart={p.chart} />
                                                        case "suggestions":
                                                            return m.id === lastAssistantId && !m.pending && !busy ?
                                                                    <SuggestionChips key={i} items={p.items} onPick={(q) => send(q)} />
                                                                :   null
                                                        case "proposal":
                                                            return (
                                                                <ProposalCard
                                                                    key={i}
                                                                    proposal={p.proposal}
                                                                    onAction={(a) => onProposal(m.id, i, p.proposal, a)}
                                                                />
                                                            )
                                                        case "feature":
                                                            return (
                                                                <FeatureCard
                                                                    key={i}
                                                                    feature={p.feature}
                                                                    onSend={() => onFeature(m.id, i, p.feature.id)}
                                                                />
                                                            )
                                                    }
                                                })}
                                                {m.pending && !m.parts.some((p) => p.type === "steps") && (
                                                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                                        <span className="h-2 w-2 animate-pulse rounded-full bg-primary" />
                                                        {m.queue && m.queue > 1 ?
                                                            `Navbatda: ${m.queue}-o'rin — boshqa bo'limga o'tsangiz ham javob shu yerda saqlanadi`
                                                        :   <ThinkingLabel since={m.createdAt} />}
                                                    </div>
                                                )}
                                                {!m.pending && (
                                                    <div className="flex items-center gap-0.5 text-muted-foreground">
                                                        <IconBtn
                                                            title="Nusxa olish"
                                                            onClick={() => {
                                                                const t = m.parts
                                                                    .map((p) => (p.type === "text" ? p.text : ""))
                                                                    .filter(Boolean)
                                                                    .join("\n\n")
                                                                navigator.clipboard?.writeText(t.replace(/\*\*/g, ""))
                                                                toast("Nusxa olindi")
                                                            }}
                                                        >
                                                            <Copy className="h-3.5 w-3.5" />
                                                        </IconBtn>
                                                        <IconBtn title="Yaxshi javob" active={m.feedback === "up"} onClick={() => onFeedback(m.id, "up")}>
                                                            <ThumbsUp className="h-3.5 w-3.5" />
                                                        </IconBtn>
                                                        <IconBtn title="Yomon javob" active={m.feedback === "down"} onClick={() => onFeedback(m.id, "down")}>
                                                            <ThumbsDown className="h-3.5 w-3.5" />
                                                        </IconBtn>
                                                        <button
                                                            type="button"
                                                            onClick={() => onShortcoming(m.id)}
                                                            className="ml-1 flex items-center gap-1 rounded-md px-1.5 py-1 text-xs hover:bg-muted hover:text-foreground"
                                                        >
                                                            <AlertTriangle className="h-3.5 w-3.5" /> Kamchilik
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>,
                                )}
                            </div>
                        </div>
                        <div className="shrink-0 px-4 pb-4 pt-2">
                            <div className="mx-auto w-full max-w-[760px]">
                                {composer}
                                <p className="mt-2 text-center text-xs text-muted-foreground">
                                    AI xato qilishi mumkin. O'zgarishlar faqat siz tasdiqlaganingizdan keyin saqlanadi.
                                </p>
                            </div>
                        </div>
                    </>
                }
            </section>
        </div>
    )
}

const IconBtn = ({
    children,
    title,
    onClick,
    active,
}: {
    children: React.ReactNode
    title: string
    onClick: () => void
    active?: boolean
}) => (
    <button
        type="button"
        title={title}
        onClick={onClick}
        className={cn("rounded-md p-1.5 hover:bg-muted hover:text-foreground", active && "text-primary")}
    >
        {children}
    </button>
)
