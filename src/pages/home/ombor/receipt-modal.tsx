import Modal from "@/components/custom/modal"
import { Button } from "@/components/ui/button"
import { WAREHOUSE_RECEIPTS } from "@/constants/api-endpoints"
import { useModal } from "@/hooks/useModal"
import { useGet } from "@/hooks/useGet"
import { usePatch } from "@/hooks/usePatch"
import { usePost } from "@/hooks/usePost"
import { KONTRAGENT_PURCHASES, onApiError, useKontragents, useRefreshFinance } from "@/pages/home/kontragent/api"
import { useSuppliersOn } from "@/hooks/use-vst-finance"
import { type PaymentMethod, useBankEnabled } from "@/components/custom/payment-method"
import type { ApiError } from "@/lib/api-error"
import { useQueryClient } from "@tanstack/react-query"
import { useEffect, useMemo, useRef, useState } from "react"
import { useFieldArray, useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { reqMsg, requiredValue, formSchema } from "@/lib/required-schema"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { useCatalog } from "./use-catalog"
import { centsToNumber, collectErrors, lineAmountCents, toNumber, todayISO } from "./utils"
import { FormValues, ReceiptDetail, emptyLine, serialCount, cleanNumbers, lotToLine } from "./receipt-types"
import { ReceiptLinesSection, ReceiptMetaSection, ReceiptPaymentSection } from "./receipt-sections"

export const RECEIPT_MODAL_KEY = "wh-receipt"
export const RECEIPT_EDIT_MODAL_KEY = "wh-receipt-edit"

const ReceiptForm = ({ receiptId }: { receiptId?: number | undefined }) => {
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
        onSuccess: (data: { payment_request: number | null; bank_transaction?: number | null | undefined }) => {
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
    }, [detail, form])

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
        onSuccess: (data: { id?: number | undefined }) => {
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
        onError: (error: ApiError) => {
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
            <ReceiptLinesSection
                form={form}
                fields={fields}
                products={products}
                total={total}
                onAdd={() => {
                    setServerError("")
                    append(emptyLine())
                }}
                onRemove={(index) => remove(index)}
            />

            <ReceiptMetaSection
                form={form}
                withSupplier={withSupplier}
                suppliers={suppliers}
                usedPriceChanged={usedPriceChanged}
            />

            <ReceiptPaymentSection
                withSupplier={withSupplier}
                bankEnabled={bankEnabled}
                via={via}
                setVia={setVia}
                control={control}
                total={total}
                debtLeft={debtLeft}
            />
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

const ReceiptModal = ({ receiptId }: { receiptId?: number | undefined }) => {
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
