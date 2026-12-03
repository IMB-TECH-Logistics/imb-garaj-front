import { toast } from "sonner"
import { apiSource as source } from "./api"
import { errText } from "./ai-utils"
import type { ActionProposal, Conversation, FeatureRequest, MessagePart } from "./types"

/** Part as patched by callers: they read proposal/feature without narrowing on `type`. */
type LoosePart = MessagePart & { proposal?: ActionProposal | undefined; feature?: FeatureRequest | undefined }

export function useMessageActions(
    active: Conversation | null,
    patchConv: (id: string, fn: (c: Conversation) => Conversation) => void,
) {
    const setPartState = (msgId: string, partIndex: number, patch: (p: LoosePart) => MessagePart) => {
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
            setPartState(msgId, i, (p) => ({ ...p, proposal: { ...p.proposal, ...res } }) as MessagePart)
            if (res.status === "approved" && action === "approve") toast.success("Saqlandi — sizning nomingizdan")
            if (res.status === "undone") toast("O'zgarish qaytarildi")
            if (res.status === "stale") toast.error("Ma'lumot boshqa birov tomonidan o'zgargan — qaytadan so'rang")
            if (res.status === "failed") toast.error(res.error || "Bajarilmadi — ruxsat yo'q yoki xato")
        } catch (e) {
            // 409 — taklif hozir boshqa so'rov bilan bajarilmoqda yoki allaqachon bajarilgan
            if ((e as { response?: { status?: number | undefined } | undefined } | null)?.response?.status === 409) {
                toast.error("Taklif hozir bajarilmoqda yoki allaqachon bajarilgan")
            } else {
                toast.error(errText(e))
            }
        }
    }

    const onFeature = async (msgId: string, i: number, id: string) => {
        try {
            const res = await source.sendFeature(id)
            setPartState(msgId, i, (p) => ({ ...p, feature: { ...p.feature, ...res } }) as MessagePart)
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
    return { onProposal, onFeature, onFeedback, onShortcoming }
}
