import axiosInstance from "@/services/axios-instance"
import type { ActionProposal, Attachment, ChatMessage, FeatureRequest } from "./types"

/** Brauzerda vaqtincha id (yuklanayotgan fayl uchun) */
export const uid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 9)}`

export type ConvMeta = { id: string; title: string; updatedAt: string }

/** Chat ma'lumot manbai: backend `ai/` */
export interface ChatSource {
    list(): Promise<ConvMeta[]>
    messages(convId: string): Promise<ChatMessage[]>
    upload(file: File, onProgress?: (pct: number) => void, signal?: AbortSignal): Promise<Attachment>
    /** xabar yuboradi; javob tayyor bo'lguncha onUpdate chaqiriladi */
    send(
        convId: string | null,
        text: string,
        files: Attachment[],
        onConv: (c: ConvMeta) => void,
        onUpdate: (m: ChatMessage) => void,
        signal: { cancelled: boolean },
    ): Promise<void>
    /** kutilayotgan javobni tayyor bo'lguncha kuzatadi */
    follow(
        convId: string,
        messageId: string,
        onUpdate: (m: ChatMessage) => void,
        signal: { cancelled: boolean },
        /** shu xodim xabari ham yangilanadi (ovozli xabar matni «🎙 …» keyin qo'shiladi) */
        userMessageId?: string,
    ): Promise<void>
    cancel(messageId: string): Promise<void>
    /** 🎙 diktovka: yuklangan ovozli fayl → matn (chatga yuborilmaydi) */
    transcribe(attachmentId: string | number, signal?: { cancelled: boolean }): Promise<string>
    proposal(id: string, action: "approve" | "reject" | "undo"): Promise<ActionProposal>
    sendFeature(id: string): Promise<FeatureRequest>
    feedback(messageId: string, value: "up" | "down" | ""): Promise<void>
    shortcoming(messageId: string, note?: string): Promise<void>
    remove(convId: string): Promise<void>
    download(file: Attachment): Promise<void>
}

/* ---------------------------------------------------------------- backend */
type ApiMsg = {
    id: number
    role: "user" | "assistant"
    status: string
    pending: boolean
    parts: ChatMessage["parts"]
    feedback: "up" | "down" | null
    attachments?: Attachment[] | undefined
    created_at: string
    queue?: number | undefined
}

const toMsg = (m: ApiMsg): ChatMessage => ({
    id: String(m.id),
    role: m.role,
    parts: m.parts || [],
    attachments: m.attachments,
    createdAt: m.created_at,
    pending: m.pending,
    feedback: m.feedback || undefined,
    queue: m.queue,
})

const toConv = (c: { id: number; title: string; updated_at: string }): ConvMeta => ({
    id: String(c.id),
    title: c.title,
    updatedAt: c.updated_at,
})

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

const FOLLOW_MAX_MS = 10 * 60 * 1000

export const apiSource: ChatSource = {
    async list() {
        const { data } = await axiosInstance.get("ai/conversations/")
        return data.map(toConv)
    },
    async messages(convId) {
        const { data } = await axiosInstance.get(`ai/conversations/${convId}/`)
        return data.messages.map(toMsg)
    },
    async upload(file, onProgress, signal) {
        const fd = new FormData()
        fd.append("file", file)
        const { data } = await axiosInstance.post("ai/attachments/", fd, {
            signal: signal as AbortSignal,
            onUploadProgress: (e) => {
                if (onProgress && e.total) onProgress(Math.min(99, Math.round((e.loaded / e.total) * 100)))
            },
        })
        return data
    },
    async send(convId, text, files, onConv, onUpdate, signal) {
        const { data } = await axiosInstance.post("ai/messages/", {
            conversation: convId ? Number(convId) : undefined,
            text,
            attachments: files.map((f) => Number(f.id)),
        })
        onConv(toConv(data.conversation))
        const [userMsg, assistant] = data.messages.map(toMsg)
        onUpdate(userMsg)
        onUpdate(assistant)
        // Xabar serverga yetdi — shundan keyingi kuzatish xatosi «yuborilmadi» degani emas (GARAJ-03-BIZ-92)
        const hasVoice = files.some((f) => f.kind === "audio")
        try {
            await apiSource.follow(String(data.conversation.id), assistant.id, onUpdate, signal, hasVoice ? userMsg.id : undefined)
        } catch (e) {
            throw Object.assign(e instanceof Error ? e : new Error("follow"), { afterSend: true, response: (e as { response?: unknown } | null)?.response })
        }
    },
    async follow(convId, messageId, onUpdate, signal, userMessageId) {
        let userSeen = ""
        // javob tayyor bo'lguncha so'rab turamiz (WebSocket emas — JWT bilan xavfsiz).
        // Xodim boshqa bo'limga o'tib qaytsa ham — suhbat ochilganda shu yerdan davom etadi.
        // Cheksiz so'rov yo'q (GARAJ-02-PERF-151): dastlabki 20 s ~0,65 s, keyin 2 s, 10 daqiqadan keyin to'xtaydi
        const started = Date.now()
        while (!signal.cancelled) {
            const elapsed = Date.now() - started
            if (elapsed > FOLLOW_MAX_MS) break
            const hidden = typeof document !== "undefined" && document.hidden
            await wait(hidden ? 3000 : elapsed < 20_000 ? 650 : 2000)
            if (signal.cancelled) break
            const res = await axiosInstance.get(`ai/conversations/${convId}/`, {
                params: { after: userMessageId ?? messageId },
            })
            if (userMessageId) {
                const u = (res.data.messages as ApiMsg[]).find((x) => String(x.id) === userMessageId)
                const key = u ? JSON.stringify(u.parts) : ""
                if (u && key !== userSeen) {
                    userSeen = key
                    onUpdate(toMsg(u))
                }
            }
            const m = (res.data.messages as ApiMsg[]).find((x) => String(x.id) === messageId)
            if (!m) break
            onUpdate(toMsg(m))
            if (!m.pending) break
        }
    },
    async transcribe(attachmentId, signal) {
        await axiosInstance.post(`ai/attachments/${attachmentId}/transcribe/`)
        const t0 = Date.now()
        while (!signal?.cancelled && Date.now() - t0 < 90_000) {
            await wait(600)
            const { data } = await axiosInstance.get(`ai/attachments/${attachmentId}/transcribe/`)
            if (data.status === "done") return data.text as string
            if (data.status === "error") throw new Error(data.error || "Ovozni matnga aylantirib bo'lmadi")
        }
        throw new Error("Ovozni matnga aylantirish juda uzoq davom etdi — qaytadan urinib ko'ring")
    },
    async cancel(messageId) {
        await axiosInstance.post(`ai/messages/${messageId}/cancel/`)
    },
    async proposal(id, action) {
        const { data } = await axiosInstance.post(`ai/proposals/${id}/${action}/`)
        return data
    },
    async sendFeature(id) {
        const { data } = await axiosInstance.post(`ai/features/${id}/send/`)
        return data
    },
    async feedback(messageId, value) {
        await axiosInstance.post(`ai/messages/${messageId}/feedback/`, { value })
    },
    async shortcoming(messageId, note) {
        await axiosInstance.post(`ai/messages/${messageId}/shortcoming/`, { note: note || "" })
    },
    async remove(convId) {
        await axiosInstance.delete(`ai/conversations/${convId}/`)
    },
    async download(file) {
        const res = await axiosInstance.get(`ai/attachments/${file.id}/download/`, { responseType: "blob" })
        const url = URL.createObjectURL(res.data)
        const a = document.createElement("a")
        a.href = url
        a.download = file.name
        a.click()
        URL.revokeObjectURL(url)
    },
}
