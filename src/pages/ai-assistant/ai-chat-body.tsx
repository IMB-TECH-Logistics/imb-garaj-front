import type { ReactNode, RefObject } from "react"
import type { Starter } from "./ai-utils"
import { EmptyState } from "./empty-state"
import { MessageList } from "./message-list"
import type { Attachment, Conversation } from "./types"
import type { useMessageActions } from "./use-message-actions"

type Actions = ReturnType<typeof useMessageActions>

export function AiChatBody({
    active, firstName, composer, send, scrollRef, download, actions, setInput, taRef, starters, busy,
}: {
    active: Conversation | null
    firstName: string
    composer: ReactNode
    send: (textArg?: string) => void
    scrollRef: RefObject<HTMLDivElement>
    download: (f: Attachment) => void
    actions: Actions
    setInput: (s: string) => void
    taRef: RefObject<HTMLTextAreaElement>
    starters: Starter[]
    busy: boolean
}) {
    const { onProposal, onFeature, onFeedback, onShortcoming } = actions
    if (!active || active.messages.length === 0) {
        return <EmptyState firstName={firstName} composer={composer} send={send} starters={starters} />
    }
    return (
        <>
            <div ref={scrollRef} className="flex-1 overflow-y-auto">
                <MessageList
                    messages={active.messages}
                    busy={busy}
                    onPickSuggestion={(q) => send(q)}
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
    )
}
