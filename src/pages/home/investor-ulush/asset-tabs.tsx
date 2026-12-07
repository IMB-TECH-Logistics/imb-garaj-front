import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { Asset, AssetKind } from "./api"
import { AssetsTable } from "./assets-table"

const KINDS: AssetKind[] = ["truck", "trailer", "other"]

type Props = {
    assets: Asset[]
    owners: { id: number; name: string }[]
    editable: boolean
    onChange?: (id: number, body: Partial<Asset>) => void
    onAdd?: ((kind: AssetKind, body: Pick<Asset, "model" | "plate" | "value_usd" | "leasing" | "kontragent">) => void) | undefined
    onDelete?: ((row: Asset) => void) | undefined
}

export const AssetTabs = ({ assets, owners, editable, onChange, onAdd, onDelete }: Props) => {
    const { t } = useTranslation()
    const [tab, setTab] = useState<AssetKind>("truck")
    return (
        <Tabs value={tab} onValueChange={(v) => setTab(v as AssetKind)} className="min-w-0">
            {KINDS.map((kind) => (
                <TabsContent key={kind} value={kind} className="mt-0">
                    <AssetsTable
                        header={
                            <TabsList className="w-fit">
                                {KINDS.map((k) => (
                                    <TabsTrigger key={k} value={k}>
                                        {t(`investor_shares.${k}s`, { defaultValue: "Boshqalar" })} ({assets.filter((a) => a.kind === k).length})
                                    </TabsTrigger>
                                ))}
                            </TabsList>
                        }
                        rows={assets.filter((a) => a.kind === kind)}
                        owners={owners}
                        editable={editable}
                        onChange={onChange ?? (() => undefined)}
                        onAdd={onAdd ? (body) => onAdd(kind, body) : undefined}
                        onDelete={onDelete}
                    />
                </TabsContent>
            ))}
        </Tabs>
    )
}
