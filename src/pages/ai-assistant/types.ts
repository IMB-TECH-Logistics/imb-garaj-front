export type ToolStep = {
    id: string
    label: string
    detail?: string | undefined
    status: "running" | "done" | "denied" | "error"
}

export type TablePart = {
    columns: string[]
    rows: (string | number)[][]
    caption?: string | undefined
}

export type ChartPart = {
    kind: "bar" | "line" | "pie"
    title?: string
    labels: string[]
    series: { name: string; values: (number | null)[] }[]
    unit?: string
}

export type ProposalChange = {
    field: string
    before: string
    after: string
}

export type ActionProposal = {
    id: string
    title: string
    target: string
    targetLink?: string | undefined
    changes: ProposalChange[]
    danger?: boolean | undefined
    status: "pending" | "approved" | "rejected" | "undone" | "stale" | "failed"
    can_undo?: boolean | undefined
    error?: string | null | undefined
}

export type FeatureRequest = {
    id: string
    section: string
    now: string
    want: string
    why: string
    source: string
    example?: string | undefined
    open_questions?: string | undefined
    kind: string
    urgency: string
    status: "draft" | "sent"
}

export type Attachment = {
    id: string | number
    name: string
    size: number
    kind: "excel" | "pdf" | "image" | "audio" | "file"
    url?: string | null | undefined
    expired?: boolean | undefined
    /** faqat brauzerda: yuklanayotgan fayl (serverga yetib bormagan) */
    uploading?: boolean | undefined
    progress?: number | undefined
    /** rasm uchun lokal ko'rinish (blob URL) */
    preview?: string | undefined
}

export type MessagePart =
    | { type: "text"; text: string }
    | { type: "steps"; steps: ToolStep[] }
    | { type: "table"; table: TablePart }
    | { type: "file"; file: Attachment }
    | { type: "proposal"; proposal: ActionProposal }
    | { type: "feature"; feature: FeatureRequest }
    | { type: "denied"; permission: string; text: string }
    | { type: "chart"; chart: ChartPart }
    | { type: "suggestions"; items: string[] }

export type ChatMessage = {
    id: string
    role: "user" | "assistant"
    parts: MessagePart[]
    attachments?: Attachment[] | undefined
    createdAt: string
    pending?: boolean | undefined
    /** navbatdagi o'rni (javob hali boshlanmagan bo'lsa) */
    queue?: number | undefined
    feedback?: "up" | "down" | undefined
}

export type Conversation = {
    id: string
    title: string
    updatedAt: string
    messages: ChatMessage[]
}
