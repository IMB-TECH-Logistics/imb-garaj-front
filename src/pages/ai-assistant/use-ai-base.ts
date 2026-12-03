import { useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { apiSource as source } from "./api"
import { errText, groupLabel } from "./ai-utils"
import type { ChatMessage, Conversation } from "./types"

/** AiAssistant holati: state, ref, effektlar va suhbat yordamchilari (bir xil tartibda) */
export function useAiBase() {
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

    return {
        convs, setConvs, activeId, setActiveId, query, setQuery, input, setInput, busy, setBusy,
        listOpen, setListOpen, dragging, setDragging, cancelRef, pendingIdRef, scrollRef, fileRef, taRef,
        active, grouped, patchConv, upsertMessage,
    }
}

export type AiBase = ReturnType<typeof useAiBase>
