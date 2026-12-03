import { format } from "date-fns"
import { pointText } from "./order-point"
import { todayIso } from "@/lib/today-iso"
import type { TripOrdersRow } from '@/types/trip'

export const toLocalInput = (value?: string | null) => (value ? format(new Date(value), "yyyy-MM-dd HH:mm") : "")

export const buildReysDefaultValues = (currentTripOrder: TripOrdersRow | undefined, id: string | undefined) => ({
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
