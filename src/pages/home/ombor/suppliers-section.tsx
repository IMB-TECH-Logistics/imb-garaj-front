import { moneyPayload } from "@/lib/money-payload"
import Modal from "@/components/custom/modal"
import PaymentMethodToggle, { type PaymentMethod, useBankEnabled } from "@/components/custom/payment-method"
import { useQueryClient } from "@tanstack/react-query"
import { FormNumberInput } from "@/components/form/number-input"
import FormTextarea from "@/components/form/textarea"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DataTable } from "@/components/ui/datatable"
import { useModal } from "@/hooks/useModal"
import { usePost } from "@/hooks/usePost"
import { cn } from "@/lib/utils"
import { Kontragent, kontragentUrl, num, onApiError, som, useKontragents, useRefreshFinance } from "@/pages/home/kontragent/api"
import { AddContragentForm } from "@/pages/home/kontragent/forms"
import { MAX_AMOUNT } from "@/pages/home/kontragent/forms-consts"
import { LedgerTable, useLedgerPage } from "@/pages/home/kontragent/ledger-table"
import { ColumnDef } from "@tanstack/react-table"
import { ArrowUpRight, Plus } from "lucide-react"
import { useNavigate, useSearch } from "@tanstack/react-router"
import { useEffect, useMemo, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { reqMsg, requiredValue, formSchema } from "@/lib/required-schema"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { subMoney, sumMoneyBy } from "@/lib/money-math"
import { looseSearch } from "@/lib/router-search"

const SUPPLIER_CREATE = "supplier-create"
const SUPPLIER_DETAIL = "supplier-detail"
const SUPPLIER_PAY = "supplier-pay"

const openDebt = (s: Kontragent) => Math.max(subMoney(num(s.balance), num(s.pending)), 0)

const PayForm = ({ supplier }: { supplier: Kontragent }) => {
    const { t } = useTranslation()
    const { closeModal } = useModal(SUPPLIER_PAY)
    const refresh = useRefreshFinance()
    const queryClient = useQueryClient()
    const bankEnabled = useBankEnabled()
    const [via, setVia] = useState<PaymentMethod>("kassa")
    const byBank = bankEnabled && via === "bank"
    const max = openDebt(supplier)
    const form = useForm<{ amount: number | ""; comment: string }>({
        defaultValues: { amount: max, comment: "" },
        resolver: zodResolver(
            formSchema({
                amount: requiredValue(reqMsg.number(t, t("suppliers.fields.amount")), (v) => Number(v) > 0 || t("investors.errors.gt_zero")),
            }),
        ),
    })
    const { mutate, isPending } = usePost({
        onSuccess: () => {
            toast.success(byBank ? t("wh.receipt.bank_paid") : t("wh.receipt.kassa_request_sent"))
            closeModal()
            refresh()
            if (byBank) queryClient.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith("checkout/bank") })
        },
        onError: onApiError(t("messages.error")),
    })

    const submit = (v: { amount: number | ""; comment: string }) => {
        const body = { amount: moneyPayload(v.amount), comment: v.comment.trim() }
        if (byBank) mutate(kontragentUrl(supplier.id, "cash"), { ...body, dir: "out", via: "bank" })
        else mutate(kontragentUrl(supplier.id, "pay-request"), body)
    }

    return (
        <form className="flex flex-col gap-3" onSubmit={form.handleSubmit(submit)}>
            <div className="rounded-lg border bg-muted/30 px-3 py-2 flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{t("suppliers.list.debt")}</span>
                <span className="font-semibold tabular-nums">{som(max)}</span>
            </div>
            <FormNumberInput
                required
                control={form.control}
                name="amount"
                label={t("suppliers.fields.amount")}
                thousandSeparator=" "
                decimalScale={0}
                allowNegative={false}
                isAllowed={({ floatValue }) => floatValue === undefined || floatValue <= MAX_AMOUNT} // G-74: qarzdan ko'p ham to'lash mumkin (ortig'i ta'minotchining bizdan qarzi)
            />
            {bankEnabled && <PaymentMethodToggle value={via} onChange={setVia} />}
            <p className="text-xs text-muted-foreground">{byBank ? t("suppliers.pay_hint_bank") : t("suppliers.pay_hint")}</p>
            <FormTextarea name="comment" label={t("suppliers.fields.comment")} methods={form} rows={3} />
            <div className="flex justify-end">
                <Button className="min-w-32" type="submit" loading={isPending}>{t("actions.save")}</Button>
            </div>
        </form>
    )
}

const SupplierDetail = ({ supplier }: { supplier: Kontragent }) => {
    const { t } = useTranslation()
    const { openModal: openPay } = useModal(SUPPLIER_PAY)
    // 02-PERF-152: daftar sahifalab olinadi (URL: sup_page / sup_page_size — suppliers jadvalining o'z sahifasi bilan to'qnashmasin)
    const navigate = useNavigate()
    const { sup_page, sup_page_size } = useSearch({ strict: false }) as { sup_page?: number | undefined; sup_page_size?: number | undefined }
    useEffect(() => {
        // Boshqa yetkazib beruvchi (yoki oyna qayta ochilganda) 1-sahifadan boshlanadi
        if (sup_page) navigate({ search: looseSearch((prev: Record<string, unknown>) => ({ ...prev, sup_page: undefined })), replace: true })
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [supplier.id])
    const { data: ledger, isLoading } = useLedgerPage(supplier.id, { page: sup_page, page_size: sup_page_size })

    return (
        <div className="flex flex-col gap-3">
            <div className="grid grid-cols-3 gap-2">
                {[
                    [t("suppliers.list.taken"), num(supplier.taken)],
                    [t("suppliers.list.paid"), num(supplier.given)],
                    [t("suppliers.list.debt"), Math.max(num(supplier.balance), 0)],
                ].map(([label, value]) => (
                    <div key={label as string} className="rounded-lg border px-3 py-2 flex flex-col">
                        <span className="text-xs text-muted-foreground">{label}</span>
                        <span className="font-semibold tabular-nums">{som(value as number)}</span>
                    </div>
                ))}
            </div>
            {num(supplier.pending) > 0 && (
                <p className="text-xs text-muted-foreground">{t("contragent.pending_sum", { amount: som(supplier.pending) })}</p>
            )}
            <div className="flex justify-end">
                <Button onClick={openPay}>
                    <ArrowUpRight className="w-4 h-4" />
                    {t("suppliers.actions.pay")}
                </Button>
            </div>
            <LedgerTable rows={ledger?.results} loading={isLoading} totalPages={ledger?.total_pages} pageParam="sup_page" pageSizeParam="sup_page_size" />
        </div>
    )
}

const SuppliersSection = () => {
    const { t } = useTranslation()
    const { data: rows = [], isLoading } = useKontragents("supplier")
    const { openModal: openCreate } = useModal(SUPPLIER_CREATE)
    const { openModal: openDetail } = useModal(SUPPLIER_DETAIL)
    const [selectedId, setSelectedId] = useState<number | null>(null)
    const selected = rows.find((r) => r.id === selectedId) ?? null
    const totalDebt = sumMoneyBy(rows, (r) => Math.max(num(r.balance), 0))

    const cols = useMemo<ColumnDef<Kontragent>[]>(
        () => [
            {
                accessorKey: "name",
                header: t("suppliers.fields.name"),
                cell: ({ row }) => (
                    <div className="flex flex-col">
                        <span className="font-medium">{row.original.name}</span>
                        {row.original.phone && <span className="text-xs text-muted-foreground">{row.original.phone}</span>}
                        {row.original.inn && <span className="text-xs text-muted-foreground">INN {row.original.inn}</span>}
                    </div>
                ),
            },
            { accessorKey: "comment", header: t("suppliers.fields.comment"), cell: ({ row }) => row.original.comment || "—" },
            { accessorKey: "taken", header: t("suppliers.list.taken"), cell: ({ row }) => <span className="tabular-nums">{som(row.original.taken)}</span> },
            { accessorKey: "given", header: t("suppliers.list.paid"), cell: ({ row }) => <span className="tabular-nums">{som(row.original.given)}</span> },
            {
                accessorKey: "balance",
                header: t("suppliers.list.debt"),
                cell: ({ row }) => {
                    const v = Math.max(num(row.original.balance), 0)
                    return <span className={cn("tabular-nums", v > 0 && "font-semibold text-amber-600")}>{v > 0 ? som(v) : "—"}</span>
                },
            },
        ],
        [t],
    )

    return (
        <div className="flex flex-col w-full gap-3">
            <DataTable
                numeration
                loading={isLoading}
                columns={cols}
                data={rows}
                onRowClick={(r) => {
                    setSelectedId(r.id)
                    openDetail()
                }}
                head={
                    <div className="flex justify-between items-center gap-3 mb-3 flex-wrap">
                        <div className="flex items-center gap-2">
                            <h1 className="text-lg">{t("suppliers.title")}</h1>
                            <Badge>{rows.length}</Badge>
                            {totalDebt > 0 && (
                                <span className="text-sm text-muted-foreground">
                                    {t("suppliers.list.total_debt")}: <span className="font-semibold text-amber-600">{som(totalDebt)}</span>
                                </span>
                            )}
                        </div>
                        <Button icon={<Plus size={16} />} onClick={openCreate}>
                            {t("suppliers.actions.add")}
                        </Button>
                    </div>
                }
            />
            <Modal title={t("suppliers.actions.add")} modalKey={SUPPLIER_CREATE}>
                <AddContragentForm fixedType="supplier" modalKey={SUPPLIER_CREATE} />
            </Modal>
            <Modal title={selected?.name} modalKey={SUPPLIER_DETAIL} size="max-w-4xl">
                {selected && <SupplierDetail supplier={selected} />}
            </Modal>
            <Modal title={t("suppliers.actions.pay_title")} modalKey={SUPPLIER_PAY}>
                {selected && <PayForm key={`${selected.id}-${selected.balance}-${selected.pending}`} supplier={selected} />}
            </Modal>
        </div>
    )
}

export default SuppliersSection
