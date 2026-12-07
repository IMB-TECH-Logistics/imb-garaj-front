import { format } from "date-fns"
import { pointText } from "./order-point"
import { todayIso } from "@/lib/today-iso"
import type { TripOrdersRow } from '@/types/trip'

export const toLocalInput = (value?: string | null) => (value ? format(new Date(value), "yyyy-MM-dd HH:mm") : "")

type Pick1 = number | string | null | undefined

export type ReysIncomeValue = {
    payment_type: number | null
    amount: string | number | null
    cash_receiver?: string | undefined
    cash_kontragent?: number | null | undefined
}

/** Reys formasi qiymatlari (useForm<ReysFormValues>). Resolver dinamik, shuning uchun tur qo'lda. */
export type ReysFormValues = {
    loading: Pick1
    unloading: Pick1
    load_point: string
    unload_point: string
    trip: string | undefined
    cargo_type: Pick1
    date: string | number
    started_at: string
    finished_at: string
    activity: string
    status: string
    is_naqd: boolean
    incomes: ReysIncomeValue[]
    client: Pick1
    direction: Pick1
    salary_amount: number | string | null
    driver: Pick1
    trailer_number: string | null
    images: File[]
    /** faqat ishlatilmayotgan NaqdAmountField uchun */
    amount?: string | undefined
}

export const buildReysDefaultValues = (currentTripOrder: TripOrdersRow | undefined, id: string | undefined): ReysFormValues => ({
            loading: currentTripOrder?.loading,
            unloading: currentTripOrder?.unloading,
            load_point: pointText(currentTripOrder?.load_lat, currentTripOrder?.load_lng),
            unload_point: pointText(currentTripOrder?.unload_lat, currentTripOrder?.unload_lng),
            trip: id,
            cargo_type: currentTripOrder?.cargo_type,
            date: currentTripOrder?.date ?? todayIso(),
            started_at: toLocalInput(currentTripOrder?.started_time ?? currentTripOrder?.pending_time),
            finished_at: toLocalInput(currentTripOrder?.completed_time),
            activity:
                currentTripOrder?.activity != null
                    ? String(currentTripOrder.activity)
                    : "1",
            status:
                currentTripOrder?.status != null && currentTripOrder.status !== -1
                    ? String(currentTripOrder.status)
                    : "0",
            is_naqd:
                !!currentTripOrder?.incomes?.length &&
                !currentTripOrder.direction &&
                !currentTripOrder.client,
            incomes:
                currentTripOrder?.incomes?.length
                    ? currentTripOrder.incomes.map((p) => ({
                        payment_type: p.payment_type,
                        amount: p.amount,
                        cash_receiver: p.cash_receiver ?? "driver",
                        cash_kontragent: p.cash_kontragent ?? null,
                    }))
                    : [
                        {
                            payment_type: null,
                            amount: "",
                            cash_receiver: "driver",
                        },
                    ],
            client: currentTripOrder?.client ?? null,
            direction: currentTripOrder?.direction ?? null,
            salary_amount: currentTripOrder?.salary_amount ?? 150000,
            driver: currentTripOrder?.driver ?? null,
            trailer_number: currentTripOrder?.trailer_number ?? null,
            images: [] as File[],
})
