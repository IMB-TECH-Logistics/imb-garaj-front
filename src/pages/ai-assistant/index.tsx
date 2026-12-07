import { useUser } from "@/constants/useUser"
import { cn } from "@/lib/utils"
import { useMemo, useState } from "react"
import { pickStarters } from "./ai-utils"
import { createConvActions } from "./ai-conv-actions"
import { AiChatBody } from "./ai-chat-body"
import { AiHeader } from "./ai-header"
import { createSendActions } from "./ai-send-actions"
import { Composer } from "./composer"
import { ConvSidebar } from "./conv-sidebar"
import { useAiBase } from "./use-ai-base"
import { useAttachments, usePasteCapture } from "./use-attachments"
import { useDictation } from "./use-dictation"
import { useMessageActions } from "./use-message-actions"

export default function AiAssistant() {
    const { data: user } = useUser()
    const firstName = user?.first_name || ""
    const [starterSeed, setStarterSeed] = useState(() => Date.now() % 1000)
    const starters = useMemo(() => {
        const actions: string[] = Array.isArray(user?.actions) ? (user?.actions as string[]) : []
        const allowed = (keys: string[]) => !!user?.is_superuser || keys.some((k) => actions.includes(k))
        return pickStarters(allowed, starterSeed)
    }, [user, starterSeed])
    const base = useAiBase()
    const {
        input, setInput, busy, listOpen, setListOpen, dragging, setDragging, query, setQuery,
        activeId, active, grouped, scrollRef, fileRef, taRef,
    } = base

    const { files, setFiles, uploading, addFiles, removeFile } = useAttachments()
    usePasteCapture(addFiles, setInput, taRef)
    const actions = useMessageActions(active, base.patchConv)

    const { openConv, removeConv, download } = createConvActions(base)
    const { send, stop, onKey, newChat: resetChat } = createSendActions(base, { files, setFiles, uploading })
    const newChat = () => {
        resetChat()
        setStarterSeed((x) => x + 1)
    }
    const { voiceUploading, dictate } = useDictation(setInput, taRef)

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
            voiceUploading={voiceUploading}
            onRecorded={dictate}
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
                <AiHeader active={active} toggleList={() => setListOpen((v) => !v)} newChat={newChat} />
                <AiChatBody
                    active={active}
                    firstName={firstName}
                    composer={composer}
                    send={send}
                    scrollRef={scrollRef}
                    download={download}
                    actions={actions}
                    setInput={setInput}
                    taRef={taRef}
                    starters={starters}
                    busy={busy}
                />
            </section>
        </div>
    )
}
