import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { reqMsg, requiredValue, formSchema } from "@/lib/required-schema"
import { useModal } from "@/hooks/useModal"
import { MANAGERS_EXPENSES, MANAGERS_ORDERS } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import type { ListResponse } from "@/types/others"
import { useGlobalStore } from "@/store/global-store"
import { useQueryClient } from "@tanstack/react-query"
import { useUser } from "@/constants/useUser"
import { useTranslation } from "react-i18next"
import { isWithinMoneyLimit } from "@/lib/money-limit"
import { FinanceRow } from "./types"
import { SalaryRouteBox, financeFormValues, type FinanceFormValues } from "./add-finance-parts"
import { useFinanceLookups } from "./use-finance-lookups"
import { useFinanceSubmit } from "./use-finance-submit"
import { FinanceAmountRow, FinanceFooterFields, FinanceFuelFields, FinanceSubmitButton } from "./add-finance-fields"


export function AddFinanceForm({
    type,
    isFuel,
    tripId,
    selectedCategoryId,
    selectedCategoryCode,
    action,
    modalKey = "kirim-xarajat-add",
    defaultPaymentMethod,
    advanceId,
}: {
    advanceId?: number | undefined
    defaultPaymentMethod?: number | undefined
    modalKey?: string | undefined
    type: "tushum" | "xarajat"
    categoryName: string
    isFuel: boolean
    tripId?: number | undefined
    selectedCategoryId: number | null
    selectedCategoryCode: string | null
    action: 1 | -1
}) {
    const { t } = useTranslation()
    const { closeModal } = useModal(modalKey)
    const { getData, clearKey } = useGlobalStore()
    const queryClient = useQueryClient()
    const editItem = getData(MANAGERS_EXPENSES) as FinanceRow | undefined
    const isEdit = !!editItem?.id
    // Hisoblangan oylik (to'lov turisiz): tahrirda to'lov turi yo'q — «Naqd» tanlansa haydovchi naqd xarajatiga tushadi
    const lockPaymentType = isEdit && editItem?.category_code === "salary" && !editItem?.payment_type
    // Zapravka moduli o'chiq tenantda stansiya maydoni ko'rsatilmaydi va yuborilmaydi.
    const { data: profile } = useUser()
    const withStation =
        isFuel && !(profile?.disabled_modules ?? []).includes("settings_petrol_stations")

    const isOrderCategory = type === "tushum" && selectedCategoryCode === "order"
    const isCodedExpense = type === "xarajat" && !!selectedCategoryCode
    const showOrderSelect = isOrderCategory || type === "xarajat"
    const { data: tripOrders } = useGet<ListResponse<unknown>>(MANAGERS_ORDERS, {
        params: { trip: tripId, page_size: 10000 },
        enabled: showOrderSelect && !!tripId,
    })
    const tripHasNoOrders = !!tripId && !!tripOrders && (tripOrders.results ?? []).length === 0
    const orderRequired = isOrderCategory || (isCodedExpense && !tripHasNoOrders)
    const isSalaryExpense = type === "xarajat" && selectedCategoryCode === "salary"
    const hidePayment = (withStation && !isEdit) || lockPaymentType
    // G-93: yangi reys xarajatida to'lov turi majburiy (zapravka orqali yoqilg'ida stansiya to'laydi — maydon yo'q)
    const paymentRequired = type === "xarajat" && !isEdit && !hidePayment

    const form = useForm<FinanceFormValues>({
        defaultValues: financeFormValues(editItem),
        resolver: zodResolver(
            formSchema({
                ...(isFuel ? { quantity: requiredValue(reqMsg.number(t, t("trips.kirim.quantity_liters"))) } : {}),
                amount: requiredValue(reqMsg.number(t, t("form.amount")), (v) => isWithinMoneyLimit(v) || t("validation.max_amount")),
                ...(showOrderSelect && orderRequired ? { order: requiredValue(reqMsg.select(t, t("trips.kirim.order"))) } : {}),
                comment: requiredValue(reqMsg.textarea(t, t("form.comment"))),
                ...(paymentRequired ? { payment_type: requiredValue(reqMsg.select(t, t("form.payment_type"))) } : {}),
            }),
        ),
    })
    const { handleSubmit, control, setValue } = form
    const { paymentTypes, orderOptions, regionOptions, salaryLookup, fromRegion, toRegion, deductFromBalance } =
        useFinanceLookups({ form, isEdit, defaultPaymentMethod, showOrderSelect, tripId, isSalaryExpense })
    const { onSubmit, isPending } = useFinanceSubmit({
        form, t, queryClient, clearKey, closeModal, editItem, isEdit,
        buildArgs: { tripId, selectedCategoryId, action, withStation, showOrderSelect, advanceId, lockPaymentType },
    })

    return (
        <form
            onSubmit={handleSubmit(onSubmit)}
            className="flex flex-col gap-3 max-h-[75vh] overflow-y-auto pr-1 no-scrollbar-x"
        >
            {isFuel && (
                <FinanceFuelFields control={control} withStation={withStation} isEdit={isEdit} editItem={editItem} />
            )}
            <FinanceAmountRow
                control={control}
                hidePayment={hidePayment}
                paymentRequired={paymentRequired}
                paymentOptions={paymentTypes?.results ?? []}
            />
            {isSalaryExpense && (
                <SalaryRouteBox
                    regionOptions={regionOptions}
                    salaryLookup={salaryLookup}
                    fromRegion={fromRegion}
                    toRegion={toRegion}
                    deductFromBalance={deductFromBalance}
                    setValue={setValue}
                    control={control}
                />
            )}
            <FinanceFooterFields
                form={form}
                showOrderSelect={showOrderSelect}
                orderRequired={orderRequired}
                orderOptions={orderOptions}
            />
            <FinanceSubmitButton isPending={isPending} />
        </form>
    )
}
