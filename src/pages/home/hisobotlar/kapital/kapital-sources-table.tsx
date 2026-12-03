import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { ChevronDown, ChevronRight } from "lucide-react"
import { Fragment } from "react"
import { M, type EquityData, type Source } from "./kapital-parts"

const SourceLine = ({ s, open, toggle }: { s: Source; open: Record<string, boolean>; toggle: (k: string) => void }) => {
                        const k = `s:${s.section}:${s.key}`
                        const has = s.details.length > 0
                        const isOpen = open[k]
                        return (
                            <Fragment key={k}>
                                <tr
                                    className={cn("border-b", has && "cursor-pointer hover:bg-muted/30")}
                                    onClick={() => has && toggle(k)}
                                >
                                    <td className="px-3 py-2">
                                        <div className="flex min-w-0 items-center gap-1.5">
                                            {has ? (
                                                isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />
                                            ) : (
                                                <span className="w-[15px]" />
                                            )}
                                            <div className="min-w-0">
                                                <div className="leading-snug">{s.label}</div>
                                                <div className="text-xs text-muted-foreground">
                                                    {s.section === "aktiv" ? "Aktiv" : "Majburiyat"}
                                                    {" · "}
                                                    <M v={s.start.total} /> → <M v={s.end.total} />
                                                </div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-3 py-2 text-right"><M v={s.effect.bank} /></td>
                                    <td className="px-3 py-2 text-right"><M v={s.effect.naqd} /></td>
                                    <td className="px-3 py-2 text-right"><M v={s.effect.total} strong /></td>
                                </tr>
                                {isOpen &&
                                    s.details.map((x, i) => (
                                        <tr key={i} className="border-b bg-muted/20 text-xs">
                                            <td className="py-1.5 pl-9 pr-3">{x.label}</td>
                                            <td className="px-3 py-1.5 text-right"><M v={x.effect.bank} /></td>
                                            <td className="px-3 py-1.5 text-right"><M v={x.effect.naqd} /></td>
                                            <td className="px-3 py-1.5 text-right"><M v={x.effect.total} /></td>
                                        </tr>
                                    ))}
                            </Fragment>
                        )
}

type Props = {
    data: EquityData
    open: Record<string, boolean>
    toggle: (k: string) => void
}

export const KapitalSourcesTable = ({ data, open, toggle }: Props) => (
                    <Card>
                        <CardContent className="p-0 overflow-x-auto">
                            <table className="w-full min-w-[720px] table-fixed text-sm">
                                <colgroup>
                                    <col />
                                    <col className="w-[16%]" />
                                    <col className="w-[16%]" />
                                    <col className="w-[18%]" />
                                </colgroup>
                                <thead>
                                    <tr className="border-b bg-muted/40 text-muted-foreground">
                                        <th className="px-3 py-2 text-left font-medium">O'zgarish manbalari (kapitalga ta'siri)</th>
                                        <th className="px-3 py-2 text-right font-medium">Bank</th>
                                        <th className="px-3 py-2 text-right font-medium">Naqd</th>
                                        <th className="px-3 py-2 text-right font-medium">Jami</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.sources.length === 0 && (
                                        <tr>
                                            <td colSpan={4} className="px-3 py-6 text-center text-muted-foreground">
                                                Bu davrda balans qatorlari o'zgarmagan.
                                            </td>
                                        </tr>
                                    )}
                                    {data.sources.map((s) => (
                                        <SourceLine key={`s:${s.section}:${s.key}`} s={s} open={open} toggle={toggle} />
                                    ))}
                                </tbody>
                            </table>
                        </CardContent>
                    </Card>
)
