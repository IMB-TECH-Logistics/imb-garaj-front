import Modal from "@/components/custom/modal"
import { FormCombobox } from "@/components/form/combobox"
import { FormDatePicker } from "@/components/form/date-picker"
import FormInput from "@/components/form/input"
import { FormNumberInput } from "@/components/form/number-input"
import FormTextarea from "@/components/form/textarea"
import { Button } from "@/components/ui/button"
import { WAREHOUSE_RECEIPTS } from "@/constants/api-endpoints"
import { useModal } from "@/hooks/useModal"
import { useGet } from "@/hooks/useGet"
import { usePatch } from "@/hooks/usePatch"
import { usePost } from "@/hooks/usePost"
import { formatMoney, formatMoneyText } from "@/lib/format-money"
import { KONTRAGENT_PURCHASES, onApiError, useKontragents, useRefreshFinance } from "@/pages/home/kontragent/api"
import { useSuppliersOn } from "@/hooks/use-vst-finance"
import PaymentMethodToggle, { type PaymentMethod, useBankEnabled } from "@/components/custom/payment-method"
import { useQueryClient } from "@tanstack/react-query"
import { Package, Plus, Trash2 } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import { useFieldArray, useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { reqMsg, requiredValue, formSchema } from "@/lib/required-schema"
import type { UseFormReturn } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import type { WhProduct } from "./types"
import { useCatalog } from "./use-catalog"
import {
    centsToNumber,
    collectErrors,
    lineAmountCents,
    toNumber,
    todayISO,
} from "./utils"

export const RECEIPT_MODAL_KEY = "wh-receipt"
export const RECEIPT_EDIT_MODAL_KEY = "wh-receipt-edit"

type LineValues = {
    lot?: number
    used?: boolean
    orig_price?: string
    product: number | ""
    quantity: string
    unit_price: string
    factory_numbers: string[]
}

type FormValues = {
    date: string
    comment: string
    price_fix_reason?: string
    lines: LineValues[]
    supplier?: number | ""
    paid_now?: number | ""
}

type ReceiptLot = {
    id: number
    product: number
    unit_price: string
    qty_in: string
    qty_left: string
    factory_number: string | null
    is_used: boolean
}

type ReceiptDetail = {
    id: number
    date: string
    comment: string | null
    lots: ReceiptLot[]
}

const emptyLine = (): LineValues => ({
    product: "",
    quantity: "1",
    unit_price: "",
    factory_numbers: [],
})

const MAX_SERIAL_QTY = 500

const serialCount = (quantity: string) =>
    Math.min(Math.max(Math.trunc(toNumber(quantity)), 0), MAX_SERIAL_QTY)

const cleanNumbers = (line: LineValues) =>
    Array.from({ length: serialCount(line.quantity) }, (_, i) =>
        (line.factory_numbers?.[i] ?? "").trim(),
    ).filter(Boolean)

type CardProps = {
    index: number
    form: UseFormReturn<FormValues>
    products: WhProduct[]
    onRemove: () => void
}

const MAX_QTY = 1_000_000
const MAX_PRICE = 10_000_000_000

const LINE_GRID = "grid grid-cols-[28px_minmax(0,1fr)_110px_160px_150px_36px] items-center gap-2"

const ReceiptLineCard = ({ index, form, products, onRemove }: CardProps) => {
    const { t } = useTranslation()
    const { control, setValue } = form
    const line = useWatch({ control, name: `lines.${index}` })
    const product = products.find((p) => p.id === Number(line?.product))

    useEffect(() => {
        if (product && !line?.unit_price && product.avg_price !== null) {
            setValue(
                `lines.${index}.unit_price`,
                String(toNumber(product.avg_price)),
            )
        }
        if (product?.is_serialized && !line?.lot && line?.quantity !== "1") {
            setValue(`lines.${index}.quantity`, "1")
        }
    }, [product?.id])

    const used = !!line?.used
    const fixedQty = !!line?.lot && !!line?.factory_numbers?.length
    const remove = used ? null : (
        <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 shrink-0 !text-red-500"
            title={t("actions.delete")}
            icon={<Trash2 size={16} />}
            onClick={onRemove}
        />
    )

    if (!line) return null

    const unit = product?.unit_name ?? ""
    const serialized = !!product?.is_serialized
    const count = serialized ? serialCount(line.quantity) : 0
    const sum = centsToNumber(lineAmountCents(line.quantity, line.unit_price))

    return (
        <div className="rounded-lg border bg-card px-2 py-2 flex flex-col gap-2">
            <div className={LINE_GRID}>
                <span className="text-xs text-muted-foreground text-center tabular-nums">{index + 1}</span>
                <div className="min-w-0 flex items-center gap-2">
                    <div className="min-w-0 flex-1">
                        <FormCombobox
                            required
                            name={`lines.${index}.product`}
                            placeholder={t("wh.receipt.choose_from_catalog")}
                            control={control}
                            options={products}
                            valueKey="id"
                            labelKey="name"
                            addButtonProps={used ? { disabled: true } : undefined}
                        />
                    </div>
                    {serialized && count === 1 && !line.lot && (
                        <div className="w-40 shrink-0" title={t("wh.receipt.factory_auto_hint")}>
                            <FormInput
                                name={`lines.${index}.factory_numbers.0`}
                                placeholder={t("wh.factory_number")}
                                className="font-mono"
                                methods={form}
                            />
                        </div>
                    )}
                </div>
                <FormNumberInput
                    required
                    name={`lines.${index}.quantity`}
                    placeholder={unit || t("form.quantity")}
                    control={control}
                    allowNegative={false}
                    decimalScale={serialized ? 0 : 2}
                    isAllowed={({ floatValue }) => floatValue === undefined || floatValue <= MAX_QTY}
                    disabled={fixedQty || (serialized && !line.lot)}
                />
                <FormNumberInput
                    required
                    name={`lines.${index}.unit_price`}
                    placeholder={t("form.unit_price")}
                    control={control}
                    allowNegative={false}
                    decimalScale={2}
                    thousandSeparator=" "
                    isAllowed={({ floatValue }) => floatValue === undefined || floatValue <= MAX_PRICE}
                />
                <span className="text-sm font-medium tabular-nums text-right whitespace-nowrap">
                    {formatMoneyText(sum)}
                </span>
                <div className="flex justify-end">{remove}</div>
            </div>

            {used && (
                <div className="text-xs text-muted-foreground">
                    {t("wh.receipt.used_line_hint")}
                </div>
            )}

        </div>
    )
}

const lotToLine = (lot: ReceiptLot): LineValues => ({
    lot: lot.id,
    used: lot.is_used,
    orig_price: String(toNumber(lot.unit_price)),
    product: lot.product,
    quantity: String(toNumber(lot.qty_in)),
    unit_price: String(toNumber(lot.unit_price)),
    factory_numbers: lot.factory_number ? [lot.factory_number] : [],
})

const ReceiptForm = ({ receiptId }: { receiptId?: number }) => {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const { closeModal } = useModal(
        receiptId ? RECEIPT_EDIT_MODAL_KEY : RECEIPT_MODAL_KEY,
    )
    const { data: catalog } = useCatalog()
    const products = useMemo(() => catalog?.results ?? [], [catalog])
    const [serverError, setServerError] = useState("")
    const suppliersOn = useSuppliersOn()
    const bankEnabled = useBankEnabled()
    const [via, setVia] = useState<PaymentMethod>("kassa")
    const withSupplier = suppliersOn && !receiptId
    const { data: suppliers = [] } = useKontragents("supplier", withSupplier)
    const refreshFinance = useRefreshFinance()
    const pendingSupplier = useRef<{ supplier: number | null; paid: number; via: PaymentMethod } | null>(null)
    const purchase = usePost({
        onSuccess: (data: { payment_request: number | null; bank_transaction?: number | null }) => {
            if (data?.bank_transaction) toast.success(t("wh.receipt.bank_paid"))
            if (data?.payment_request) toast.success(t("wh.receipt.kassa_request_sent"))
            refreshFinance()
        },
        onError: onApiError(t("wh.receipt.kassa_request_failed")),
    })

    const form = useForm<FormValues>({
        defaultValues: { date: todayISO(), comment: "", price_fix_reason: "", lines: [], supplier: "", paid_now: "" },
        resolver: zodResolver(
            formSchema({
                date: requiredValue(reqMsg.date(t)),
                lines: z.array(
                    formSchema({
                        product: requiredValue(reqMsg.select(t)),
                        quantity: requiredValue(reqMsg.number(t)),
                        unit_price: requiredValue(reqMsg.number(t)),
                    }),
                ),
            }),
        ),
    })
    const { control, handleSubmit } = form
    const { fields, append, remove } = useFieldArray({ control, name: "lines" })

    const { data: detail } = useGet<ReceiptDetail>(
        `${WAREHOUSE_RECEIPTS}/${receiptId}`,
        { enabled: !!receiptId },
    )
    useEffect(() => {
        if (!detail) return
        form.reset({
            date: detail.date,
            comment: detail.comment ?? "",
            price_fix_reason: "",
            lines: detail.lots.map(lotToLine),
        })
    }, [detail])

    const lines = useWatch({ control, name: "lines" })
    const priceFixReason = useWatch({ control, name: "price_fix_reason" }) ?? ""
    // Ishlatilgan (olingan) mahsulot narxi o'zgartirilsa — sabab majburiy
    const usedPriceChanged = lines.some(
        (l) => l.used && l.orig_price !== undefined && toNumber(l.unit_price) !== toNumber(l.orig_price),
    )

    const total = centsToNumber(
        lines.reduce(
            (sum, line) => sum + lineAmountCents(line.quantity, line.unit_price),
            0n,
        ),
    )

    const paidNowRaw = useWatch({ control, name: "paid_now" })
    const paidNow = Math.min(Number(paidNowRaw === "" || paidNowRaw === undefined ? 0 : paidNowRaw) || 0, total)
    const debtLeft = Math.max(total - paidNow, 0)

    const serializedOf = (id: number | "") =>
        !!products.find((p) => p.id === Number(id))?.is_serialized

    const validationError = (() => {
        if (!lines.length) return t("wh.receipt.err_empty")
        if (lines.some((l) => !l.product)) return t("wh.receipt.err_product")
        if (lines.some((l) => !(toNumber(l.quantity) > 0))) {
            return t("wh.receipt.err_quantity")
        }
        const numbers = lines.flatMap((l) =>
            serializedOf(l.product) && !l.lot ? cleanNumbers(l) : [],
        )

        if (new Set(numbers).size !== numbers.length) {
            return t("wh.receipt.err_factory_dup")
        }
        if (lines.some((l) => l.unit_price === "")) {
            return t("wh.receipt.err_price")
        }
        if (usedPriceChanged && !priceFixReason.trim()) {
            return t("wh.receipt.err_price_fix_reason")
        }
        return ""
    })()

    const onSaved = {
        onSuccess: (data: { id?: number }) => {
            const pending = pendingSupplier.current
            if (pending && data?.id && (pending.supplier || pending.paid > 0)) {
                purchase.mutate(KONTRAGENT_PURCHASES, {
                    receipt: data.id,
                    kontragent: pending.supplier,
                    paid_now: pending.paid,
                    ...(bankEnabled ? { via: pending.via } : {}),
                })
            }
            pendingSupplier.current = null
            toast.success(t("wh.receipt.saved"))
            closeModal()
            queryClient.invalidateQueries({
                predicate: (query) =>
                    String(query.queryKey[0]).startsWith("warehouse/"),
            })
        },
        onError: (error: any) => {
            const messages = collectErrors(error?.response?.data)
            setServerError(messages.join(" · ") || t("messages.error"))
        },
    }
    const { mutate, isPending } = usePost(onSaved)
    const patch = usePatch(onSaved)

    const onSubmit = (values: FormValues) => {
        setServerError("")
        const paid = Math.min(Number(values.paid_now === "" || values.paid_now === undefined ? 0 : values.paid_now) || 0, total)
        const supplier = values.supplier ? Number(values.supplier) : null
        const payVia: PaymentMethod = bankEnabled ? via : "kassa"
        const wantsPurchase = withSupplier
        if (wantsPurchase && paid < total && !supplier) {
            setServerError(t("wh.receipt.err_debt_needs_supplier"))
            return
        }
        if (wantsPurchase && paid > 0 && payVia === "bank" && !supplier) {
            setServerError(t("wh.receipt.err_bank_needs_supplier"))
            return
        }
        pendingSupplier.current = wantsPurchase ? { supplier, paid, via: payVia } : null
        const payload = {
            date: values.date,
            comment: values.comment.trim() || (receiptId ? null : undefined),
            ...(receiptId && usedPriceChanged ? { price_fix_reason: (values.price_fix_reason ?? "").trim() } : {}),
            lines: values.lines.map((line) => ({
                ...(line.lot && { lot: line.lot }),
                product: Number(line.product),
                quantity:
                    serializedOf(line.product) ?
                        serialCount(line.quantity)
                    :   line.quantity,
                unit_price: line.unit_price,
                ...(serializedOf(line.product) &&
                    !line.lot && {
                        factory_numbers: cleanNumbers(line),
                    }),
            })),
        }
        if (receiptId) patch.mutate(`${WAREHOUSE_RECEIPTS}/${receiptId}`, payload)
        else mutate(WAREHOUSE_RECEIPTS, payload)
    }

    const error = validationError || serverError

    return (
        <form
            onSubmit={handleSubmit(onSubmit)}
            className="flex flex-col gap-3 p-0.5"
        >
            <section className="md:col-span-2 rounded-lg border bg-muted/20 p-4">
                <div className="grid grid-cols-1 gap-4">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="font-medium text-sm">{t("wh.products")}</span>
                        <Button
                            type="button"
                            size="sm"
                            icon={<Plus size={16} />}
                            onClick={() => {
                                setServerError("")
                                append(emptyLine())
                            }}
                        >
                            {t("wh.receipt.add_manual")}
                        </Button>
                    </div>

                    {!!fields.length && (
                        <div className={`${LINE_GRID} px-2 text-xs text-muted-foreground`}>
                            <span className="text-center">№</span>
                            <span>{t("wh.product")}</span>
                            <span>{t("form.quantity")}</span>
                            <span>{t("form.unit_price")}</span>
                            <span className="text-right">{t("page.total")}</span>
                            <span />
                        </div>
                    )}
                    <div className="flex flex-col gap-2 max-h-[50vh] overflow-y-auto no-scrollbar-x">
                        {fields.length ?
                            fields.map((field, index) => (
                                <ReceiptLineCard
                                    key={field.id}
                                    index={index}
                                    form={form}
                                    products={products}
                                    onRemove={() => remove(index)}
                                />
                            ))
                        :   <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground flex flex-col items-center gap-2">
                                <Package size={28} className="text-primary" />
                                <div>{t("wh.receipt.no_lines")}</div>
                            </div>
                        }
                    </div>
                    {!!fields.length && (
                        <div className="flex items-baseline justify-end gap-2 px-2 pt-2 pr-[52px] border-t">
                            <span className="text-sm text-muted-foreground">{t("page.total")}:</span>
                            <span className="font-semibold tabular-nums whitespace-nowrap">
                                {formatMoneyText(total)} {t("page.som")}
                            </span>
                        </div>
                    )}
                </div>
            </section>

            <section className="md:col-span-2 rounded-lg border bg-muted/20 p-4">
                <div className="grid grid-cols-1 gap-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <FormDatePicker
                            required
                            fullWidth
                            name="date"
                            label={t("form.date")}
                            control={control}
                        />
                        {withSupplier && (
                            <FormCombobox
                                control={control}
                                name="supplier"
                                label={t("suppliers.fields.supplier")}
                                options={suppliers}
                                labelKey="name"
                                valueKey="id"
                            />
                        )}
                    </div>

                    <FormTextarea
                        name="comment"
                        label={t("form.comment")}
                        methods={form}
                    />
                    {usedPriceChanged && (
                        <div className="flex flex-col gap-1">
                            <FormTextarea
                                name="price_fix_reason"
                                label={t("wh.receipt.price_fix_reason")}
                                methods={form}
                            />
                            <span className="text-xs text-muted-foreground">{t("wh.receipt.price_fix_reason_hint")}</span>
                        </div>
                    )}
                </div>
            </section>

            {withSupplier ?
                <section className="rounded-lg border bg-muted/20 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                    {bankEnabled && (
                        <div className="sm:col-span-2">
                            <PaymentMethodToggle value={via} onChange={setVia} />
                        </div>
                    )}
                    <FormNumberInput
                        name="paid_now"
                        label={t("wh.receipt.paid_now")}
                        placeholder="0"
                        control={control}
                        allowNegative={false}
                        decimalScale={0}
                        thousandSeparator=" "
                        isAllowed={({ floatValue }) => floatValue === undefined || floatValue <= total}
                    />
                    <div className="flex flex-col gap-1">
                        <span className="text-sm text-muted-foreground">{t("wh.receipt.left_as_debt")}</span>
                        <span className={`h-10 flex items-center gap-1 font-semibold tabular-nums ${debtLeft > 0 ? "text-amber-600" : ""}`}>
                            {formatMoney(debtLeft)} {t("page.som")}
                        </span>
                    </div>
                    <p className="sm:col-span-2 text-xs text-muted-foreground">
                        {bankEnabled && via === "bank" ? t("suppliers.pay_hint_bank") : t("wh.receipt.paid_now_hint")}
                    </p>
                </section>
            :   <div className="rounded-lg bg-muted/60 p-3 flex items-center justify-between gap-3">
                    <div className="font-medium">{t("page.total")}</div>
                    <div className="text-right">
                        <div className="font-medium tabular-nums">
                            {formatMoney(total)} {t("page.som")}
                        </div>
                    </div>
                </div>
            }
            <div className="flex items-center justify-end gap-3 pt-1">
                {error && (
                    <span className="text-xs text-destructive">{error}</span>
                )}
                <Button
                    type="submit"
                    className="min-w-36"
                    disabled={!!validationError || (!!receiptId && !detail)}
                    loading={isPending || patch.isPending}
                >
                    {t("actions.save")}
                </Button>
            </div>
        </form>
    )
}

const ReceiptModal = ({ receiptId }: { receiptId?: number }) => {
    const { t } = useTranslation()
    if (receiptId !== undefined) {
        return (
            <Modal
                modalKey={RECEIPT_EDIT_MODAL_KEY}
                title={t("wh.receipt.edit_title", { id: receiptId })}
                size="max-w-5xl"
            >
                {receiptId > 0 && <ReceiptForm key={receiptId} receiptId={receiptId} />}
            </Modal>
        )
    }
    return (
        <Modal
            modalKey={RECEIPT_MODAL_KEY}
            title={t("wh.receipt.title")}
            size="max-w-5xl"
        >
            <ReceiptForm />
        </Modal>
    )
}

export default ReceiptModal
