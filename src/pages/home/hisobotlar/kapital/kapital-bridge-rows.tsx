import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { AlertTriangle, Check, ChevronDown, ChevronRight, ExternalLink } from "lucide-react"
import { Fragment } from "react"
import { M, type BridgeRow, type EquityData } from "./kapital-parts"

export const UnexplainedRow = ({ s, balanced, data }: { s: BridgeRow; balanced: boolean; data: EquityData }) => {
                            return balanced ? (
                                <tr key={s.key} className="border-b font-semibold text-green-600">
                                    <td className="px-3 py-2">
                                        <span className="inline-flex items-center gap-1.5">
                                            <span className="text-muted-foreground">±</span> Tushuntirilmagan farq: 0 <Check size={16} />
                                        </span>
                                    </td>
                                    <td className="px-3 py-2 text-right" />
                                    <td className="px-3 py-2 text-right" />
                                    <td className="px-3 py-2 text-right">0 ✓</td>
                                </tr>
                            ) : (
                                <tr key={s.key} className="border-b bg-amber-50 font-semibold text-amber-700 dark:bg-amber-950/30 dark:text-amber-400">
                                    <td className="px-3 py-2">
                                        <div className="inline-flex items-center gap-1.5">
                                            <AlertTriangle size={16} /> Tushuntirilmagan farq
                                        </div>
                                        <div className="text-xs font-normal">
                                            kiritilmagan yoki noto'g'ri yozilgan operatsiya bor — pastdagi o'zgarish manbalariga qarang
                                        </div>
                                        {data.unexplained.note && (
                                            <div className="text-xs font-normal">{data.unexplained.note}</div>
                                        )}
                                    </td>
                                    <td className="px-3 py-2 text-right" />
                                    <td className="px-3 py-2 text-right" />
                                    <td className="px-3 py-2 text-right">
                                        <M v={s.total} className="text-amber-700 dark:text-amber-400" />
                                    </td>
                                </tr>
                            )
}

type LineProps = {
    s: BridgeRow
    data: EquityData
    open: Record<string, boolean>
    toggle: (k: string) => void
    navigate: (o: { to: "/moliyaviy-hisobot/$id"; params: { id: string } }) => unknown
}

export const BridgeLine = ({ s, data, open, toggle, navigate }: LineProps) => {
                        const has = s.details.length > 0
                        const isOpen = open[`b:${s.key}`]
                        const strong = s.key === "open" || s.key === "close"
                        return (
                            <Fragment key={s.key}>
                                <tr
                                    className={cn(
                                        "border-b",
                                        has && "cursor-pointer hover:bg-muted/30",
                                        strong && "font-semibold",
                                        s.key === "close" && "bg-muted/40",
                                    )}
                                    onClick={() => has && toggle(`b:${s.key}`)}
                                >
                                    <td className="px-3 py-2">
                                        <div className="flex min-w-0 items-center gap-1.5">
                                            {has ? (
                                                isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />
                                            ) : (
                                                <span className="w-[15px]" />
                                            )}
                                            <div className="min-w-0">
                                                <div className="leading-snug">
                                                    {s.sign && <span className="mr-1.5 text-muted-foreground">{s.sign}</span>}
                                                    {s.label}
                                                </div>
                                                {s.key === "profit" && data.report && (
                                                    <Button
                                                        size="sm"
                                                        variant="link"
                                                        className="h-auto gap-1 p-0 text-xs"
                                                        onClick={(e) => {
                                                            e.stopPropagation()
                                                            navigate({ to: "/moliyaviy-hisobot/$id", params: { id: String(data.report!.id) } })
                                                        }}
                                                    >
                                                        Oylik hisobotni ochish <ExternalLink size={12} />
                                                    </Button>
                                                )}
                                                {s.note && <div className="text-xs font-normal text-muted-foreground">{s.note}</div>}
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-3 py-2 text-right"><M v={s.bank} /></td>
                                    <td className="px-3 py-2 text-right"><M v={s.naqd} /></td>
                                    <td className="px-3 py-2 text-right"><M v={s.total} strong /></td>
                                </tr>
                                {isOpen &&
                                    s.details.map((x, i) => (
                                        <tr key={i} className="border-b bg-muted/20 text-xs">
                                            <td className="py-1.5 pl-9 pr-3">{x.label}</td>
                                            <td className="px-3 py-1.5 text-right"><M v={x.bank} /></td>
                                            <td className="px-3 py-1.5 text-right"><M v={x.naqd} /></td>
                                            <td className="px-3 py-1.5 text-right"><M v={x.total} /></td>
                                        </tr>
                                    ))}
                            </Fragment>
                        )
}
