import { AlertTriangle, Bot, Copy, Pencil, ThumbsDown, ThumbsUp } from "lucide-react"
import { RefObject } from "react"
import { toast } from "sonner"
import { IconBtn } from "./icon-btn"
import { Chart, SuggestionChips } from "./parts-chart"
import { Denied, FeatureCard, FileCard, ProposalCard, RichText, Steps, Table, ThinkingLabel } from "./parts"
import type { ActionProposal, Attachment, ChatMessage } from "./types"

export function MessageList({
    messages, busy, onPickSuggestion, download, onProposal, onFeature, onFeedback, onShortcoming, setInput, taRef,
}: {
    messages: ChatMessage[]
    busy: boolean
    onPickSuggestion: (text: string) => void
    download: (f: Attachment) => void
    onProposal: (msgId: string, i: number, prop: ActionProposal, action: "approve" | "reject" | "undo") => void
    onFeature: (msgId: string, i: number, id: string) => void
    onFeedback: (msgId: string, v: "up" | "down") => void
    onShortcoming: (msgId: string) => void
    setInput: (s: string) => void
    taRef: RefObject<HTMLTextAreaElement>
}) {
    const lastAssistantId = messages.length ? messages[messages.length - 1]?.id : null
    return (
    <div className="mx-auto w-full max-w-[760px] space-y-6 px-4 py-6">
        {messages.map((m) =>
            m.role === "user" ?
                <div key={m.id} className="flex flex-col items-end gap-2">
                    {m.attachments?.length ?
                        <div className="flex flex-wrap justify-end gap-2">
                            {m.attachments.map((f) => (
                                <FileCard key={f.id} file={f} onDownload={() => download(f)} />
                            ))}
                        </div>
                    :   null}
                    {m.parts.map((p, i) =>
                        p.type === "text" ?
                            <div
                                key={i}
                                className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-[15px] text-primary-foreground selection:bg-white/40 selection:text-primary-foreground"
                            >
                                {p.text}
                            </div>
                        :   null,
                    )}
                    {m.parts.some((p) => p.type === "text") && (
                        <div className="flex items-center gap-0.5 text-muted-foreground">
                            <IconBtn
                                title="Nusxa olish"
                                onClick={() => {
                                    const t = m.parts
                                        .map((p) => (p.type === "text" ? p.text : ""))
                                        .join("\n")
                                    navigator.clipboard?.writeText(t)
                                    toast("Nusxa olindi")
                                }}
                            >
                                <Copy className="h-3.5 w-3.5" />
                            </IconBtn>
                            <IconBtn
                                title="Tahrirlash — matn yozish maydoniga qaytadi"
                                onClick={() => {
                                    const t = m.parts
                                        .map((p) => (p.type === "text" ? p.text : ""))
                                        .join("\n")
                                    setInput(t)
                                    setTimeout(() => {
                                        taRef.current?.focus()
                                        taRef.current?.setSelectionRange(t.length, t.length)
                                    }, 0)
                                }}
                            >
                                <Pencil className="h-3.5 w-3.5" />
                            </IconBtn>
                        </div>
                    )}
                </div>
            :   <div key={m.id} className="flex gap-3">
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <Bot className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-3">
                        {m.parts.map((p, i) => {
                            switch (p.type) {
                                case "text":
                                    return <RichText key={i} text={p.text} />
                                case "steps":
                                    return <Steps key={i} steps={p.steps} live={m.pending} since={m.createdAt} />
                                case "table":
                                    return <Table key={i} table={p.table} />
                                case "file":
                                    return <div key={i}><FileCard file={p.file} onDownload={() => download(p.file)} /></div>
                                case "denied":
                                    return <Denied key={i} text={p.text} permission={p.permission} />
                                case "chart":
                                    return <Chart key={i} chart={p.chart} />
                                case "suggestions":
                                    return m.id === lastAssistantId && !m.pending && !busy ?
                                            <SuggestionChips key={i} items={p.items} onPick={onPickSuggestion} />
                                        :   null
                                case "proposal":
                                    return (
                                        <ProposalCard
                                            key={i}
                                            proposal={p.proposal}
                                            onAction={(a) => onProposal(m.id, i, p.proposal, a)}
                                        />
                                    )
                                case "feature":
                                    return (
                                        <FeatureCard
                                            key={i}
                                            feature={p.feature}
                                            onSend={() => onFeature(m.id, i, p.feature.id)}
                                        />
                                    )
                            }
                        })}
                        {m.pending && !m.parts.some((p) => p.type === "steps") && (
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <span className="h-2 w-2 animate-pulse rounded-full bg-primary" />
                                {m.queue && m.queue > 1 ?
                                    `Navbatda: ${m.queue}-o'rin — boshqa bo'limga o'tsangiz ham javob shu yerda saqlanadi`
                                :   <ThinkingLabel since={m.createdAt} />}
                            </div>
                        )}
                        {!m.pending && (
                            <div className="flex items-center gap-0.5 text-muted-foreground">
                                <IconBtn
                                    title="Nusxa olish"
                                    onClick={() => {
                                        const t = m.parts
                                            .map((p) => (p.type === "text" ? p.text : ""))
                                            .filter(Boolean)
                                            .join("\n\n")
                                        navigator.clipboard?.writeText(t.replace(/\*\*/g, ""))
                                        toast("Nusxa olindi")
                                    }}
                                >
                                    <Copy className="h-3.5 w-3.5" />
                                </IconBtn>
                                <IconBtn title="Yaxshi javob" active={m.feedback === "up"} onClick={() => onFeedback(m.id, "up")}>
                                    <ThumbsUp className="h-3.5 w-3.5" />
                                </IconBtn>
                                <IconBtn title="Yomon javob" active={m.feedback === "down"} onClick={() => onFeedback(m.id, "down")}>
                                    <ThumbsDown className="h-3.5 w-3.5" />
                                </IconBtn>
                                <button
                                    type="button"
                                    onClick={() => onShortcoming(m.id)}
                                    className="ml-1 flex items-center gap-1 rounded-md px-1.5 py-1 text-xs hover:bg-muted hover:text-foreground"
                                >
                                    <AlertTriangle className="h-3.5 w-3.5" /> Kamchilik
                                </button>
                            </div>
                        )}
                    </div>
                </div>,
        )}
    </div>
    )
}
