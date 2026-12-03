import { formatPhoneNumber } from "@/pages/home/settings/customers/phone-number"

export const InfoField = ({
    label,
    value,
    icon,
}: {
    label: string
    value: React.ReactNode
    icon?: React.ReactNode | undefined
}) => (
    <div className="text-sm leading-6 break-words flex items-start gap-2">
        {icon && (
            <span className="text-muted-foreground shrink-0 mt-1">{icon}</span>
        )}
        <span className="text-muted-foreground w-44 shrink-0">{label}:</span>
        <span className="text-foreground min-w-0 flex-1">
            {value === null || value === undefined || value === "" ?
                <span className="text-muted-foreground">—</span>
            :   value}
        </span>
    </div>
)

export const InfoSection = ({
    title,
    children,
}: {
    title: string
    children: React.ReactNode
}) => (
    <section className="border rounded-2xl px-5 py-4 bg-card shadow-sm">
        <h2 className="text-lg font-semibold mb-3">{title}</h2>
        <div className="flex flex-col gap-1.5">{children}</div>
    </section>
)

export const HeadRow = ({
    icon,
    label,
    children,
}: {
    icon: React.ReactNode
    label: string
    children: React.ReactNode
}) => (
    <div className="flex items-center flex-wrap sm:gap-3 gap-1.5">
        <div className="flex items-center gap-2 min-w-36 text-muted-foreground">
            {icon}
            <span>{label}:</span>
        </div>
        <span>{children}</span>
    </div>
)

export const SumRow = ({
    label,
    children,
}: {
    label: string
    children: React.ReactNode
}) => (
    <div className="flex w-full gap-2 items-center justify-between border-b pb-1">
        <span className="shrink-0 text-muted-foreground">{label}</span>
        <span className="font-medium text-right tabular-nums whitespace-nowrap">
            {children}
        </span>
    </div>
)

export const relative = (phone?: string | null, contact?: string | null) =>
    phone ?
        <span>
            {formatPhoneNumber(phone)}
            {contact ?
                <span className="text-muted-foreground"> · {contact}</span>
            :   null}
        </span>
    :   null
