import { toast } from "sonner"
import { Dispatch, RefObject, SetStateAction, useEffect, useRef, useState } from "react"
import { apiSource as source, uid } from "./api"
import { errText } from "./ai-utils"
import type { Attachment } from "./types"

export function useAttachments() {
    const [files, setFiles] = useState<Attachment[]>([])
    const [uploading, setUploading] = useState(0)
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
        // Tur tekshiruvi sudrab tashlash/Ctrl+V da ham ishlaydi; ortiqcha fayllar jimgina tashlanmaydi (GARAJ-02-SEC-152)
        const ALLOWED = /\.(xlsx?|csv|pdf|png|jpe?g|webp)$/i
        const incoming = Array.from(list)
        const bad = incoming.filter((f) => f.name && f.name !== "image.png" && !ALLOWED.test(f.name) && !/^image\/(png|jpeg|webp)$/.test(f.type))
        if (bad.length) toast.error(bad.map((f) => f.name).join(", ") + " — fayl turi qo'llab-quvvatlanmaydi")
        const okList = incoming.filter((f) => !bad.includes(f))
        const room = Math.max(0, 5 - files.length)
        if (okList.length > room) toast.error("Bitta xabarga 5 tagacha fayl biriktiriladi")
        const arr = okList.slice(0, room)
        const tooBig = arr.find((f) => f.size > 20 * 1024 * 1024)
        if (tooBig) {
            toast.error(tooBig.name + " — 20 MB dan katta")
            return
        }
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
    return { files, setFiles, uploading, addFiles, removeFile }
}

export function usePasteCapture(
    addFiles: (list: FileList | File[]) => void,
    setInput: Dispatch<SetStateAction<string>>,
    taRef: RefObject<HTMLTextAreaElement>,
) {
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
}
