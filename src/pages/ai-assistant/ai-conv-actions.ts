import { toast } from "sonner"
import { apiSource as source } from "./api"
import { errText } from "./ai-utils"
import type { AiBase } from "./use-ai-base"
import type { Attachment } from "./types"

/** Suhbatni ochish, o'chirish, faylni yuklab olish */
export function createConvActions(b: AiBase) {
    const { activeId, busy, setActiveId, setBusy, setConvs, patchConv, upsertMessage, cancelRef, pendingIdRef } = b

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

    return { openConv, removeConv, download }
}
