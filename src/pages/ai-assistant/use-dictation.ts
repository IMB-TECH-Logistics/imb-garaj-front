import { Dispatch, RefObject, SetStateAction, useState } from "react"
import { toast } from "sonner"
import { apiSource as source } from "./api"
import { errText } from "./ai-utils"

/** 🎙 diktovka: ovoz → matn YOZISH MAYDONIGA (darrov yuborilmaydi — xodim tahrirlab o'zi yuboradi) */
export function useDictation(setInput: Dispatch<SetStateAction<string>>, taRef: RefObject<HTMLTextAreaElement>) {
    const [voiceUploading, setVoiceUploading] = useState(false)
    const dictate = async (file: File) => {
        setVoiceUploading(true)
        try {
            const saved = await source.upload(file)
            const text = (await source.transcribe(saved.id)).trim()
            if (!text) {
                toast("Ovozdan matn chiqmadi — aniqroq gapirib qayta urinib ko'ring")
                return
            }
            setInput((prev) => (prev.trim() ? prev.replace(/\s+$/, "") + " " + text : text))
            requestAnimationFrame(() => {
                const ta = taRef.current
                if (!ta) return
                ta.focus()
                ta.setSelectionRange(ta.value.length, ta.value.length)
            })
        } catch (e) {
            toast.error(e instanceof Error && !(e as { response?: unknown }).response ? e.message : "Ovozni matnga aylantirib bo'lmadi: " + errText(e))
        } finally {
            setVoiceUploading(false)
        }
    }
    return { voiceUploading, dictate }
}
