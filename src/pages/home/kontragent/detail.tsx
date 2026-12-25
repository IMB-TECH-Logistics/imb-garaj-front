import Modal from "@/components/custom/modal"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { useHasAction } from "@/constants/useUser"
import { useVstFinance } from "@/hooks/use-vst-finance"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { cn } from "@/lib/utils"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Navigate, useNavigate, useSearch } from "@tanstack/react-router"
import { ArrowDownLeft, ArrowLeft, ArrowUpRight } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Input } from "@/components/ui/input"
import Select from "@/components/ui/select"
import { YearMonthRange } from "@/components/custom/year-month-range"
import { useTranslation } from "react-i18next"
import { EntryDir, Kontragent, TYPE_STYLE, kontragentUrl, num, som } from "./api"
import { EditDeleteActions } from "./edit-actions"
import { CONTRAGENT_TX, ContragentTxForm } from "./forms"
import { LedgerTable, useLedgerPage } from "./ledger-table"
import { DuesCard, DuesSummary, useKontragentDues } from "./dues-card"
import { RentCard } from "./rent-card"
import { SettlementCard } from "./settlement-card"
import { useSettlement } from "./settlement"
import { OwnedVehiclesCard, useOwnedVehicles } from "./owned-vehicles-card"
import { subMoney } from "@/lib/money-math"
import { looseSearch } from "@/lib/router-search"

const ContragentDetail = ({ id }: { id: number }) => {
    const { t } = useTranslation()
    const vst = useVstFinance()
    const { data: owned = [] } = useOwnedVehicles(id)
    const hasDues = useKontragentDues(id).rows.length > 0
    const { data: settlement } = useSettlement(id)
    const settled = !!settlement?.enabled && !hasDues
    const navigate = useNavigate()
    const investorPage = useHasAction("investor_view") && vst
    const { data: row, isLoading, refetch: refetchRow } = useGet<Kontragent>(kontragentUrl(id))
    const [tab, setTab] = useState<"cars" | "tx">("cars")
    const [dirFilter, setDirFilter] = useState("all")
    const [kindFilter, setKindFilter] = useState("all")
    const [fromDate, setFromDate] = useState("")
    const [toDate, setToDate] = useState("")
    const [query, setQuery] = useState("")
    const [search, setSearch] = useState("")
    useEffect(() => {
        const timer = setTimeout(() => setSearch(query.trim()), 300)
        return () => clearTimeout(timer)
    }, [query])
    const filtered = dirFilter !== "all" || kindFilter !== "all" || !!fromDate || !!toDate || !!search
    // Filtr o'zgarsa 1-sahifaga qaytamiz (02-PERF-152: filtrlar serverda)
    const { page, page_size } = useSearch({ strict: false }) as { page?: number | undefined; page_size?: number | undefined }
    const firstRun = useRef(true)
    useEffect(() => {
        if (firstRun.current) {
            firstRun.current = false
            return
        }
        navigate({ search: looseSearch((prev: Record<string, unknown>) => ({ ...prev, page: undefined })) })
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dirFilter, kindFilter, fromDate, toDate, search])
    const { data: ledger, isLoading: ledgerLoading } = useLedgerPage(id, {
        page,
        page_size,
        dir: dirFilter === "all" ? undefined : dirFilter,
        kind: kindFilter === "all" ? undefined : kindFilter,
        from_date: fromDate || undefined,
        to_date: toDate || undefined,
        search: search || undefined,
    })
    const { openModal: openTx } = useModal(CONTRAGENT_TX)
    const [dir, setDir] = useState<EntryDir>("in")

    const listUrl = row?.type === "investor" ? "/investor-royxati" : "/kontragentlar"
    const back = () => navigate({ to: listUrl })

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

    if (investorPage && row.type === "investor") return <Navigate to="/investor-royxati/$id" params={{ id: String(id) }} replace />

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
                            // chiqim limiti keshdagi (5 daqiqa) balansdan emas, modal ochilganda yangilanadi (BIZ-170/91)
                            void refetchRow()
                            openTx()
                        }}
                    >
                        <ArrowUpRight className="w-4 h-4" />
                        {t("contragent.tx.out_btn")}
                    </Button>
                </div>
            </div>

            {settled && <SettlementCard id={id} data={settlement} />}

            {!settled && <div className={cn("grid grid-cols-1 gap-3", hasDues ? "sm:grid-cols-2" : "sm:grid-cols-3")}>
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
            </div>}

            <DuesSummary kontragentId={id} />
            <DuesCard kontragentId={id} />

            {owned.length === 0 && row.type === "investor" && <RentCard row={row} />}

            <Tabs value={owned.length > 0 ? tab : "tx"} onValueChange={(v) => setTab(v as "cars" | "tx")} className="flex flex-col gap-3">
            {owned.length > 0 && (
                <TabsList className="w-fit">
                    <TabsTrigger value="cars">{t("contragent.owned.title", { count: owned.length })}</TabsTrigger>
                    <TabsTrigger value="tx">
                        {t("contragent.tx.title")} ({ledger?.count ?? 0})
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
                        :   <h2 className="text-base font-semibold mr-auto">{t("contragent.tx.title")} ({ledger?.count ?? 0})</h2>}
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
                                ...(["cash", "goods", "service", "trip", "fuel", "leasing"] as const).map((k) => ({ value: k, label: t(`contragent.kind.${k}`) })),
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
                    <LedgerTable rows={ledger?.results} loading={ledgerLoading} hideBalance={filtered || settled} totalPages={ledger?.total_pages} />
                </CardContent>
            </Card>
            </TabsContent>
            </Tabs>

            <Modal title={t(dir === "in" ? "contragent.tx.in_btn" : "contragent.tx.out_btn")} modalKey={CONTRAGENT_TX}>
                <ContragentTxForm
                    key={dir}
                    contragentId={id}
                    dir={dir}
                    investor={row.type === "investor"}
                    max={dir === "out" && (row.type === "investor" || row.type === "supplier") ? Math.max(subMoney(balance, num(row.pending)), 0) : undefined}
                />
            </Modal>
        </div>
    )
}

export default ContragentDetail
