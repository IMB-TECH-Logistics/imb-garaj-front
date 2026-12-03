import { cn } from "@/lib/utils"

export const IconBtn = ({
    children,
    title,
    onClick,
    active,
}: {
    children: React.ReactNode
    title: string
    onClick: () => void
    active?: boolean | undefined
}) => (
    <button
        type="button"
        title={title}
        onClick={onClick}
        className={cn("rounded-md p-1.5 hover:bg-muted hover:text-foreground", active && "text-primary")}
    >
        {children}
    </button>
)
