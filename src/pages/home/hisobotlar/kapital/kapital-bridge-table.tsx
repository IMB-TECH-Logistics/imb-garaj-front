import { Card, CardContent } from "@/components/ui/card"
import type { EquityData } from "./kapital-parts"
import { BridgeLine, UnexplainedRow } from "./kapital-bridge-rows"

type Props = {
    data: EquityData
    balanced: boolean
    open: Record<string, boolean>
    toggle: (k: string) => void
    navigate: React.ComponentProps<typeof BridgeLine>["navigate"]
}

export const KapitalBridgeTable = ({ data, balanced, open, toggle, navigate }: Props) => (
                    <Card>
                        <CardContent className="p-0 overflow-x-auto">
                            <table className="w-full min-w-[620px] table-fixed text-sm">
                                <colgroup>
                                    <col />
                                    <col className="w-[19%]" />
                                    <col className="w-[19%]" />
                                    <col className="w-[21%]" />
                                </colgroup>
                                <thead>
                                    <tr className="border-b bg-muted/40 text-muted-foreground">
                                        <th className="px-3 py-2 text-left font-medium">Kapital o'zgarishi ko'prigi</th>
                                        <th className="px-3 py-2 text-right font-medium">Bank</th>
                                        <th className="px-3 py-2 text-right font-medium">Naqd</th>
                                        <th className="px-3 py-2 text-right font-medium">Jami</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.bridge.map((s) =>
                                        s.key === "unexplained" ? (
                                            <UnexplainedRow key={s.key} s={s} balanced={balanced} data={data} />
                                        ) : (
                                            <BridgeLine key={s.key} s={s} data={data} open={open} toggle={toggle} navigate={navigate} />
                                        ),
                                    )}
                                </tbody>
                            </table>
                        </CardContent>
                    </Card>)
