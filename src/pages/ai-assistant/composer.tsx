import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { ArrowUp, Paperclip, ShieldCheck, Square } from "lucide-react"
import { Dispatch, KeyboardEvent, RefObject, SetStateAction } from "react"
import { useTranslation } from "react-i18next"
import { FileCard } from "./parts"
import { VoiceButton } from "./voice-button"
import type { Attachment } from "./types"

export function Composer({
    files, input, setInput, dragging, setDragging, taRef, fileRef, addFiles, removeFile, onKey, busy, stop, send, uploading, voiceUploading, onRecorded,
}: {
    files: Attachment[]
    input: string
    setInput: Dispatch<SetStateAction<string>>
    dragging: boolean
    setDragging: (v: boolean) => void
    taRef: RefObject<HTMLTextAreaElement>
    fileRef: RefObject<HTMLInputElement>
    addFiles: (list: FileList | File[]) => void
    removeFile: (id: Attachment["id"]) => void
    onKey: (e: KeyboardEvent<HTMLTextAreaElement>) => void
    busy: boolean
    stop: () => void
    send: (textArg?: string, filesArg?: Attachment[]) => void
    uploading: number
    voiceUploading: boolean
    onRecorded: (file: File) => void
}) {
    const { t } = useTranslation()
    return (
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
            aria-label={t("actions.question_input")}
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
                <VoiceButton disabled={voiceUploading} busy={voiceUploading} onRecorded={onRecorded} />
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
}
