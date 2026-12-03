import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { MessageSquarePlus, Search, Trash2 } from "lucide-react"
import { useTranslation } from "react-i18next"
import type { Conversation } from "./types"

export function ConvSidebar({
    listOpen, newChat, query, setQuery, grouped, activeId, openConv, removeConv,
}: {
    listOpen: boolean
    newChat: () => void
    query: string
    setQuery: (q: string) => void
    grouped: [string, Conversation[]][]
    activeId: string | null
    openConv: (id: string) => void
    removeConv: (id: string) => void
}) {
    const { t } = useTranslation()
    return (
    <aside
        className={cn(
            "flex shrink-0 flex-col border-r border-border bg-muted/20 transition-[width] duration-200",
            listOpen ? "w-[272px]" : "w-0 overflow-hidden border-r-0",
        )}
    >
        <div className="space-y-2 p-3">
            <Button onClick={newChat} variant="outline" className="w-full justify-start gap-2 bg-card">
                <MessageSquarePlus className="h-4 w-4" /> Yangi suhbat
            </Button>
            <div className="relative">
                <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Qidirish"
                    aria-label={t("actions.search_chats")}
                    className="h-9 w-full rounded-md border border-border bg-card pl-8 pr-2 text-sm outline-none focus:border-primary/50"
                />
            </div>
        </div>
        <nav className="flex-1 overflow-y-auto px-2 pb-3">
            {grouped.map(([g, list]) => (
                <div key={g} className="mb-2">
                    <div className="px-2 pb-1 pt-2 text-xs font-medium text-muted-foreground">{g}</div>
                    {list.map((c) => (
                        <div
                            key={c.id}
                            className={cn(
                                "group flex items-center rounded-md text-sm",
                                c.id === activeId ? "bg-primary/10 text-primary" : "hover:bg-muted",
                            )}
                        >
                            <button
                                type="button"
                                onClick={() => openConv(c.id)}
                                className="min-w-0 flex-1 truncate px-2 py-2 text-left"
                            >
                                {c.title}
                            </button>
                            <button
                                type="button"
                                onClick={() => removeConv(c.id)}
                                className="mr-1 hidden rounded p-1 text-muted-foreground hover:bg-background hover:text-destructive group-hover:block"
                                title="O'chirish"
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                            </button>
                        </div>
                    ))}
                </div>
            ))}
            {grouped.length === 0 && (
                <div className="px-2 py-6 text-center text-sm text-muted-foreground">Suhbat topilmadi</div>
            )}
        </nav>
    </aside>
    )
}
