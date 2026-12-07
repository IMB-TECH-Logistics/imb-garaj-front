import type { Dispatch, KeyboardEvent, SetStateAction } from "react"
import { toast } from "sonner"
import { apiSource as source } from "./api"
import { errText } from "./ai-utils"
import type { Attachment } from "./types"
import type { AiBase } from "./use-ai-base"

type SendDeps = {
    files: Attachment[]
    setFiles: Dispatch<SetStateAction<Attachment[]>>
    uploading: number
}

/** Xabar yuborish, to'xtatish, klaviatura va yangi suhbat */
export function createSendActions(b: AiBase, { files, setFiles, uploading }: SendDeps) {
    const {
        input, setInput, busy, setBusy, activeId, setActiveId, setConvs, patchConv, upsertMessage,
        cancelRef, pendingIdRef, taRef,
    } = b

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

    const newChat = () => {
        if (busy) stop()
        setActiveId(null)
        setInput("")
        setFiles([])
        setTimeout(() => taRef.current?.focus(), 0)
    }

    return { send, stop, onKey, newChat }
}
