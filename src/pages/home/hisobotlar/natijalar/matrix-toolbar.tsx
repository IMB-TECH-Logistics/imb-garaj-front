import { cn } from "@/lib/utils"
import { ReactNode } from "react"
import { PERIODS } from "./matrix-parts"

type Props = {
    period: number
    setPeriod: (v: number) => unknown
    group: "m" | "q" | "y"
    setGroup: (v: "m" | "q" | "y") => unknown
    showDelta: boolean
    setShowDelta: (v: boolean) => void
    actions?: ReactNode | undefined
}

export function MatrixToolbar({ period, setPeriod, group, setGroup, showDelta, setShowDelta, actions }: Props) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1 rounded-md border p-0.5 text-sm">
                    {PERIODS.map((p) => (
                        <button
                            key={p.v}
                            type="button"
                            onClick={() => setPeriod(p.v)}
                            className={cn("rounded px-3 py-1 transition-colors", period === p.v ? "bg-muted font-medium" : "text-muted-foreground hover:text-foreground")}
                        >
                            {p.l}
                        </button>
                    ))}
                </div>
                <div className="flex items-center gap-1 rounded-md border p-0.5 text-sm">
                    {(
                        [
                            ["m", "Oylar"],
                            ["q", "Choraklar"],
                            ["y", "Yillar"],
                        ] as const
                    ).map(([v, l]) => (
                        <button
                            key={v}
                            type="button"
                            onClick={() => setGroup(v)}
                            className={cn("rounded px-3 py-1 transition-colors", group === v ? "bg-muted font-medium" : "text-muted-foreground hover:text-foreground")}
                        >
                            {l}
                        </button>
                    ))}
                </div>
                <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer select-none">
                    <input type="checkbox" checked={showDelta} onChange={(e) => setShowDelta(e.target.checked)} />
                    O'zgarish %
                </label>
            </div>
            {actions}
        </div>
    )
}
