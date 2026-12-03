import { Button } from "@/components/ui/button"
import { MessageSquarePlus, PanelLeft } from "lucide-react"
import { TelegramLink } from "./telegram-link"
import type { Conversation } from "./types"

export function AiHeader({
    active, toggleList, newChat,
}: {
    active: Conversation | null
    toggleList: () => void
    newChat: () => void
}) {
    return (
        <div className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-3">
            <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 text-muted-foreground"
                onClick={toggleList}
                title="Suhbatlar ro'yxati"
            >
                <PanelLeft className="h-[18px] w-[18px]" />
            </Button>
            <div className="min-w-0 flex-1 truncate font-medium">{active?.title ?? "AI yordamchi"}</div>
            {active && (
                <Button size="sm" variant="ghost" className="gap-1.5 text-muted-foreground" onClick={newChat}>
                    <MessageSquarePlus className="h-4 w-4" /> Yangi
                </Button>
            )}
            <TelegramLink />
        </div>
    )
}
