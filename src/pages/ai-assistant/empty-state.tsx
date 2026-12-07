import { Bot } from "lucide-react"
import { ReactNode } from "react"
import type { Starter } from "./ai-utils"

export function EmptyState({ firstName, composer, send, starters }: { firstName: string; composer: ReactNode; send: (text?: string) => void; starters: Starter[] }) {
    return (
        <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-8">
            <div className="w-full max-w-[720px]">
                <div className="mb-8 text-center">
                    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                        <Bot className="h-6 w-6" />
                    </div>
                    <h1 className="text-2xl font-semibold tracking-tight">
                        {firstName ? `Salom, ${firstName}! ` : ""}Nima yordam beray?
                    </h1>
                    <p className="mt-2 text-sm text-muted-foreground">
                        Savol bering, fayl tashlang yoki ma'lumotni tuzatishni so'rang — hammasi sizning ruxsatlaringiz
                        doirasida va sizning nomingizdan bajariladi.
                    </p>
                </div>
                {composer}
                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {starters.map((s) => (
                        <button
                            key={s.title}
                            type="button"
                            onClick={() => send(s.text)}
                            className="rounded-xl border border-border bg-card px-4 py-3 text-left transition-colors hover:border-primary/40 hover:bg-primary/5"
                        >
                            <div className="text-sm font-medium">{s.title}</div>
                            <div className="mt-0.5 truncate text-sm text-muted-foreground">{s.text}</div>
                        </button>
                    ))}
                </div>
            </div>
        </div>
    )
}
