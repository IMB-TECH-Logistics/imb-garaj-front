import { Button } from "@/components/ui/button"
import { useUser } from "@/constants/useUser"
import { cn } from "@/lib/utils"
import { MessageSquarePlus, PanelLeft } from "lucide-react"
import { KeyboardEvent, useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { apiSource as source } from "./api"
import { errText, groupLabel } from "./ai-utils"
import { Composer } from "./composer"
import { ConvSidebar } from "./conv-sidebar"
import { EmptyState } from "./empty-state"
import { MessageList } from "./message-list"
import { TelegramLink } from "./telegram-link"
import type { Attachment, ChatMessage, Conversation } from "./types"
import { useAttachments, usePasteCapture } from "./use-attachments"
import { useMessageActions } from "./use-message-actions"

export default function AiAssistant() {
    const { data: user } = useUser()
    const firstName = user?.first_name || ""
    const [convs, setConvs] = useState<Conversation[]>([])
    const [activeId, setActiveId] = useState<string | null>(null)
    const [query, setQuery] = useState("")
    const [input, setInput] = useState("")
    const [busy, setBusy] = useState(false)
    const [listOpen, setListOpen] = useState(() => typeof window === "undefined" || window.innerWidth >= 768)
    const [dragging, setDragging] = useState(false)

    const cancelRef = useRef({ cancelled: false })
    // Sahifadan chiqilganda javob kuzatuvi (so'rov sikli) to'xtasin (GARAJ-02-PERF-151)
    useEffect(() => {
        const ref = cancelRef
        return () => {
            ref.current.cancelled = true
        }
    }, [])
    const pendingIdRef = useRef<string | null>(null)
    const scrollRef = useRef<HTMLDivElement>(null)
    const fileRef = useRef<HTMLInputElement>(null)
    const taRef = useRef<HTMLTextAreaElement>(null)

    const active = convs.find((c) => c.id === activeId) ?? null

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

    const { files, setFiles, uploading, addFiles, removeFile } = useAttachments()
    usePasteCapture(addFiles, setInput, taRef)
    const { onProposal, onFeature, onFeedback, onShortcoming } = useMessageActions(active, patchConv)

    const send = async (textArg?: string) => {
        const text = (textArg ?? input).trim()
        if ((!text && !files.length) || busy || uploading) return
        const sentFiles = files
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
            if ((e as { afterSend?: boolean | undefined } | null)?.afterSend) {
                // Xabar serverga yetgan: yozuv va fayllarni qaytarmaymiz, faqat kuzatish uzilganini aytamiz
                toast.error("Xabar yuborildi, lekin javobni kuzatish uzildi. Suhbatni qayta oching.")
                const pid = pendingIdRef.current
                if (pid && convId) patchConv(convId, (c) => ({ ...c, messages: c.messages.map((m) => (m.id === pid ? { ...m, pending: false } : m)) }))
            } else {
                toast.error(errText(e))
                if (!textArg) {
                    setInput(text)
                    setFiles(sentFiles)
                }
            }
        } finally {
            pendingIdRef.current = null
            setBusy(false)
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
        setTimeout(() => taRef.current?.focus(), 0)
    }
    const composer = (
        <Composer
            files={files}
            input={input}
            setInput={setInput}
            dragging={dragging}
            setDragging={setDragging}
            taRef={taRef}
            fileRef={fileRef}
            addFiles={addFiles}
            removeFile={removeFile}
            onKey={onKey}
            busy={busy}
            stop={stop}
            send={send}
            uploading={uploading}
        />
    )

    return (
        <div
            className={cn(
                "flex overflow-hidden border-t border-border bg-background",
                "-mx-4 -mb-10 -mt-4 h-[calc(100vh-64px)] min-h-[520px]",
            )}
        >
            <ConvSidebar
                listOpen={listOpen}
                newChat={newChat}
                query={query}
                setQuery={setQuery}
                grouped={grouped}
                activeId={activeId}
                openConv={openConv}
                removeConv={removeConv}
            />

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
                    <EmptyState firstName={firstName} composer={composer} send={send} />
                :   <>
                        <div ref={scrollRef} className="flex-1 overflow-y-auto">
                            <MessageList
                                messages={active.messages}
                                download={download}
                                onProposal={onProposal}
                                onFeature={onFeature}
                                onFeedback={onFeedback}
                                onShortcoming={onShortcoming}
                                setInput={setInput}
                                taRef={taRef}
                            />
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
