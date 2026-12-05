import Modal from "@/components/custom/modal"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { cn } from "@/lib/utils"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useNavigate } from "@tanstack/react-router"
import { ArrowDownLeft, ArrowLeft, ArrowUpRight } from "lucide-react"
import { useMemo, useState } from "react"
import { Input } from "@/components/ui/input"
import Select from "@/components/ui/select"
import { YearMonthRange } from "@/components/custom/year-month-range"
import { useTranslation } from "react-i18next"
import { EntryDir, Kontragent, TYPE_STYLE, kontragentUrl, num, som } from "./api"
import { EditDeleteActions } from "./edit-actions"
import { CONTRAGENT_TX, ContragentTxForm } from "./forms"
import { LedgerTable, useLedger } from "./ledger-table"
import { DuesCard, DuesSummary, useKontragentDues } from "./dues-card"
import { RentCard } from "./rent-card"
import { OwnedVehiclesCard, useOwnedVehicles } from "./owned-vehicles-card"

const ContragentDetail = ({ id }: { id: number }) => {
    const { t } = useTranslation()
    const { data: owned = [] } = useOwnedVehicles(id)
    const hasDues = useKontragentDues(id).rows.length > 0
    const navigate = useNavigate()
    const { data: row, isLoading } = useGet<Kontragent>(kontragentUrl(id))
    const { data: ledger, isLoading: ledgerLoading } = useLedger(id)
    const [tab, setTab] = useState<"cars" | "tx">("cars")
    const [dirFilter, setDirFilter] = useState("all")
    const [kindFilter, setKindFilter] = useState("all")
    const [fromDate, setFromDate] = useState("")
    const [toDate, setToDate] = useState("")
    const [query, setQuery] = useState("")
    const filtered = dirFilter !== "all" || kindFilter !== "all" || !!fromDate || !!toDate || !!query.trim()
    const filteredLedger = useMemo(() => {
        const q = query.trim().toLowerCase()
        return (ledger ?? []).filter((r) =>
            (dirFilter === "all" || r.dir === dirFilter)
            && (kindFilter === "all" || r.kind === kindFilter)
            && (!fromDate || r.date.slice(0, 10) >= fromDate)
            && (!toDate || r.date.slice(0, 10) <= toDate)
            && (!q || (r.comment ?? "").toLowerCase().includes(q) || String(num(r.amount)).includes(q.replace(/\s/g, ""))),
        )
    }, [ledger, dirFilter, kindFilter, fromDate, toDate, query])
    const { openModal: openTx } = useModal(CONTRAGENT_TX)
    const [dir, setDir] = useState<EntryDir>("in")

    const listUrl = row?.type === "investor" ? "/investor-royxati" : "/kontragentlar"
    const back = () => navigate({ to: listUrl as any })

    if (!row) {
        return (
            <div className="flex flex-col items-start gap-3">
                <Button variant="ghost" onClick={back}>
                    <ArrowLeft className="w-4 h-4" />
                    {t("contragent.title")}
                </Button>
                {!isLoading && <p className="text-muted-foreground">{t("contragent.not_found")}</p>}
            </div>
        )
    }

    const balance = num(row.balance)

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                    <Button variant="ghost" size="icon" aria-label={t("contragent.title")} onClick={back}>
                        <ArrowLeft className="w-4 h-4" />
                    </Button>
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <h1 className="text-xl font-semibold truncate">{row.name}</h1>
                            <Badge variant="outline" className={cn("font-medium", TYPE_STYLE[row.type])}>{t(`contragent.type.${row.type}`)}</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{[row.phone, row.comment].filter(Boolean).join(" · ") || "—"}</p>
                    </div>
                </div>
                <div className="flex flex-wrap gap-2">
                    <EditDeleteActions row={row} listUrl={listUrl} />
                    <Button
                        onClick={() => {
                            setDir("in")
                            openTx()
                        }}
                    >
                        <ArrowDownLeft className="w-4 h-4" />
                        {t("contragent.tx.in_btn")}
                    </Button>
                    <Button
                        onClick={() => {
                            setDir("out")
                            openTx()
                        }}
                    >
                        <ArrowUpRight className="w-4 h-4" />
                        {t("contragent.tx.out_btn")}
                    </Button>
                </div>
            </div>

            <div className={cn("grid grid-cols-1 gap-3", hasDues ? "sm:grid-cols-2" : "sm:grid-cols-3")}>
                <Card>
                    <CardContent className="p-4 flex flex-col gap-1">
                        <span className="text-sm text-muted-foreground">{t("contragent.tx.in_total")}</span>
                        <span className="text-2xl font-semibold tabular-nums">{som(row.taken)}</span>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-4 flex flex-col gap-1">
                        <span className="text-sm text-muted-foreground">{t("contragent.tx.out_total")}</span>
                        <span className="text-2xl font-semibold tabular-nums">{som(row.given)}</span>
                        {num(row.pending) > 0 && <span className="text-xs text-muted-foreground">{t("contragent.pending_sum", { amount: som(row.pending) })}</span>}
                    </CardContent>
                </Card>
                {!hasDues && <Card className={cn(balance > 0 && "border-destructive/40", balance < 0 && "border-green-600/40")}>
                    <CardContent className="p-4 flex flex-col gap-1">
                        <span className="text-sm text-muted-foreground">
                            {balance ? t(balance > 0 ? "contragent.we_owe" : "contragent.they_owe") : t("contragent.fields.balance")}
                        </span>
                        <span className={cn("text-2xl font-semibold tabular-nums", balance > 0 && "text-destructive", balance < 0 && "text-green-600")}>
                            {balance ? som(Math.abs(balance)) : t("contragent.settled")}
                        </span>
                    </CardContent>
                </Card>}
            </div>

            <DuesSummary kontragentId={id} />
            <DuesCard kontragentId={id} />

            {owned.length === 0 && row.type === "investor" && <RentCard row={row} />}

            <Tabs value={owned.length > 0 ? tab : "tx"} onValueChange={(v) => setTab(v as "cars" | "tx")} className="flex flex-col gap-3">
            {owned.length > 0 && (
                <TabsList className="w-fit">
                    <TabsTrigger value="cars">{t("contragent.owned.title", { count: owned.length })}</TabsTrigger>
                    <TabsTrigger value="tx">
                        {t("contragent.tx.title")} ({filteredLedger.length})
                    </TabsTrigger>
                </TabsList>
            )}
            {owned.length > 0 && (
                <TabsContent value="cars" className="mt-0">
                    <OwnedVehiclesCard rows={owned} hideTitle />
                </TabsContent>
            )}
            <TabsContent value="tx" className="mt-0">
            <Card>
                <CardContent className="p-4 flex flex-col gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                        {owned.length > 0 ?
                            <span className="mr-auto" />
                        :   <h2 className="text-base font-semibold mr-auto">{t("contragent.tx.title")} ({filteredLedger.length})</h2>}
                        <Select
                            className="w-36"
                            value={dirFilter}
                            setValue={setDirFilter}
                            label={t("contragent.filter.all")}
                            options={[
                                { value: "all", label: t("contragent.filter.all") },
                                { value: "in", label: t("contragent.tx.in") },
                                { value: "out", label: t("contragent.tx.out") },
                            ]}
                        />
                        <Select
                            className="w-40"
                            value={kindFilter}
                            setValue={setKindFilter}
                            label={t("contragent.filter.all")}
                            options={[
                                { value: "all", label: t("contragent.filter.all") },
                                ...(["cash", "goods", "service", "trip"] as const).map((k) => ({ value: k, label: t(`contragent.kind.${k}`) })),
                            ]}
                        />
                        <YearMonthRange
                            clearable
                            from={fromDate}
                            to={toDate}
                            onChange={(a, b) => {
                                setFromDate(a ?? "")
                                setToDate(b ?? "")
                            }}
                        />
                        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("contragent.filter.search")} className="w-52" />
                    </div>
                    <LedgerTable rows={filteredLedger} loading={ledgerLoading} hideBalance={filtered} />
                </CardContent>
            </Card>
            </TabsContent>
            </Tabs>

            <Modal title={t(dir === "in" ? "contragent.tx.in_btn" : "contragent.tx.out_btn")} modalKey={CONTRAGENT_TX}>
                <ContragentTxForm
                    key={dir}
                    contragentId={id}
                    dir={dir}
                    max={dir === "out" && (row.type === "investor" || row.type === "supplier") ? Math.max(balance, 0) : undefined}
                />
            </Modal>
        </div>
    )
}

export default ContragentDetail
