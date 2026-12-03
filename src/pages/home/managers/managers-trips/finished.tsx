import { cn } from "@/lib/utils"
import { FormDatePicker } from "@/components/form/date-picker"
import { FormNumberInput } from "@/components/form/number-input"
import { Button } from "@/components/ui/button"
import {
    DRIVERS_OVERVIEW,
    MANAGERS_TRIPS,
} from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { usePost } from "@/hooks/usePost"
import { useUser } from "@/constants/useUser"
import KassaCloseSection, { KassaCloseState } from "./kassa-close-section"
import CloseDateField from "./close-date-field"
import { FinishEndImage, SalaryStatusBanner, UnconfirmedWarning, errorTextOf, unconfirmedCount } from "./finished-parts"
import { useModal } from "@/hooks/useModal"
import { usePatch } from "@/hooks/usePatch"
import { useGlobalStore } from "@/store/global-store"
import { IS_READY } from "@/store/ready-mode"
import { useQueryClient } from "@tanstack/react-query"
import { useNavigate, useParams } from "@tanstack/react-router"
import { startOfDay } from "date-fns"
import { useEffect, useMemo, useRef, useState } from "react"
import { finishedResolver, type FinishedOpts } from "@/lib/form-schemas/r10b"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { todayIso } from "@/lib/today-iso"
import type { ManagerTrips } from '@/types/managers'

type TripOrder = {
    id: number
    salary_given: boolean
}

export default function FinishManagerTrips({ onTabChange }: { tab?: "info" | "kassa" | undefined; onTabChange?: ((t: "info" | "kassa") => void) | undefined } = {}) {
    const { t } = useTranslation()
    const { id } = useParams({ strict: false })
    const navigate = useNavigate()
    const { closeModal } = useModal(`${MANAGERS_TRIPS}-finished`)
    const queryClient = useQueryClient()
    const { getData } = useGlobalStore()
    const item = getData("finished") as ManagerTrips | undefined
    const { data: me } = useUser()
    const isKassaV2 = me?.kassa_mode === "driver_cash" && me?.kassa_version === 2
    const [kassa, setKassa] = useState<KassaCloseState | null>(null)
    useEffect(() => {
        if (isKassaV2) onTabChange?.("kassa")
    // eslint-disable-next-line react-hooks/exhaustive-deps -- kassa rejimi aniqlanganda tab bir marta almashadi; onTabChange (ota-komponent funksiyasi) qo'shilsa foydalanuvchi tanlagan tab qayta "kassa"ga qaytariladi
    }, [isKassaV2])
    const [closing, setClosing] = useState(false)
    const [closeDate, setCloseDate] = useState("")
    const [unconfirmed, setUnconfirmed] = useState<number | null>(null)
    const fuelKind = String((item as { fuel_type?: string | null | undefined; vehicle_fuel?: string | null | undefined } | undefined)?.fuel_type ?? (item as { vehicle_fuel?: string | null | undefined } | undefined)?.vehicle_fuel ?? "").toLowerCase()
    const fuelUnit = fuelKind.includes("methane") || fuelKind.includes("metan") ? "m³" : "litr"

    // majburiy maydonlar rejimga (IS_READY / kassa v2) va aylanma boshlanish yurishiga bog'liq
    const optsRef = useRef<FinishedOpts>({ showEnd: false, startMileage: 0, fuelUnit })
    optsRef.current = {
        showEnd: !IS_READY && !isKassaV2,
        startMileage: item?.start_mileage || 0,
        fuelUnit,
    }
    const resolver = useMemo(() => finishedResolver(t, () => optsRef.current), [t])

    const form = useForm<ManagerTrips>({
        resolver,
        defaultValues: {
            ...item,
            vehicle: id,
            end: item?.end ?? todayIso(),
        },
    })

    const { handleSubmit, reset, control, watch, setValue } = form

    const today = startOfDay(new Date())
    const tripStart = item?.start ? startOfDay(new Date(item.start)) : today
    const minEndDate = tripStart > today ? tripStart : today

    const driverId = item?.driver
    const tripId = item?.id

    const { data: tripOrders, isLoading: ordersLoading } = useGet<TripOrder[]>(
        driverId && tripId
            ? `${DRIVERS_OVERVIEW}/${driverId}/trips/${tripId}/orders`
            : "",
        {
            enabled: !!driverId && !!tripId && !isKassaV2,
        },
    )

    const unpaidOrders = useMemo(
        () => (tripOrders ?? []).filter((o) => !o.salary_given),
        [tripOrders],
    )
    const totalOrders = tripOrders?.length ?? 0
    const paidOrders = totalOrders - unpaidOrders.length
    const canFinish = isKassaV2 ? !!kassa?.ready : !ordersLoading && unpaidOrders.length === 0

    const startImage = watch("start_mileage_image") as File | string | null
    void startImage
    const endImage = watch("end_mileage_image") as File | string | null

    const startMileage = watch("start_mileage")
    void startMileage
    const endMileage = watch("end_mileage")

    function removeImage(name: "start_mileage_image" | "end_mileage_image") {
        setValue(name, null)
    }

    function onSuccess() {
        queryClient.invalidateQueries({ queryKey: [MANAGERS_TRIPS] })
        toast.success(
            item?.id
                ? t("messages.success_edit")
                : t("messages.success_add"),
        )
        closeModal()
        reset()
    }

    const headers = { "Content-Type": "multipart/form-data" }

    const { mutateAsync: patchTripAsync } = usePatch({ meta: { skipGlobalError: true } }, { headers })
    const { mutateAsync: postCloseAsync } = usePost<unknown, { new_trip?: number | string | undefined; status?: string | undefined }>({ meta: { skipGlobalError: true } })

    const errorText = (e: unknown) => errorTextOf(e, t("trips.row.error"))

    const handleCloseError = (e: unknown) => {
        const n = unconfirmedCount(e)
        if (n) setUnconfirmed(n)
        else toast.error(errorText(e))
    }

    async function finishWithKassa(formData: FormData, tripId: number) {
        if (!kassa) return
        setClosing(true)
        try {
            await patchTripAsync(`${MANAGERS_TRIPS}/${tripId}`, formData)
            const res = await postCloseAsync(`checkout/kassa-v2/trips/${tripId}/close`, {
                salaries: kassa.salaries,
                expenses: kassa.expenses,
                settle: kassa.settle,
                ...(closeDate ? { date: closeDate } : {}),
            })
            queryClient.invalidateQueries({
                predicate: (q) => {
                    const k = String(q.queryKey[0])
                    return k.startsWith(MANAGERS_TRIPS) || k.includes("cashflow") || k.startsWith("checkout/kassa-v2")
                },
            })
            if (res?.new_trip) toast.success(t("trips.finish.closed_new_trip", { id: tripId, new: res.new_trip }))
            else toast.success(res?.status === "yopildi" ? t("trips.finish.closed") : t("trips.finish.closed_request_sent"))
            closeModal()
            reset()
        } catch (e) {
            handleCloseError(e)
            queryClient.invalidateQueries({ queryKey: [MANAGERS_TRIPS] })
        } finally {
            setClosing(false)
        }
    }

    function onSubmit(values: ManagerTrips, force = false) {
        if (!canFinish) {
            toast.error(
                t("trips.finish.unpaid_salary", { count: unpaidOrders.length }),
            )
            return
        }
        const formData = new FormData()
        formData.append("end_mileage", String(values.end_mileage))
        if (!closeDate) formData.append("end", values.end)
        formData.append("end_fuel", String(values.end_fuel))
        if (values.end_mileage_image instanceof File) {
            formData.append("end_mileage_image", values.end_mileage_image)
        }
        if (force) formData.append("force_unconfirmed", "true")
        setUnconfirmed(null)

        if (isKassaV2) {
            finishWithKassa(formData, Number(values.id))
            return
        }
        setClosing(true)
        patchTripAsync(`${MANAGERS_TRIPS}/${values.id}`, formData)
            .then(onSuccess)
            .catch(handleCloseError)
            .finally(() => setClosing(false))
    }

    function goToSalaryPage() {
        if (!driverId || !tripId) return
        closeModal()
        navigate({
            to: "/haydovchilar/$id/aylanma/$tripId",
            params: { id: String(driverId), tripId: String(tripId) },
            search: { name: item?.driver_name ?? undefined } as never,
        })
    }

    const techFields = (
        <>

                <div className={cn("grid gap-3 items-start", IS_READY ? "grid-cols-2" : "grid-cols-3")}>
                    {!IS_READY && isKassaV2 && (
                        <CloseDateField value={closeDate} onChange={setCloseDate} label={t("form.end_date")} />
                    )}
                    {!IS_READY && !isKassaV2 && (
                        <FormDatePicker
                            control={control}
                            required
                            name="end"
                            label={t("form.end_date")}
                            calendarProps={{ disabled: { before: minEndDate } }}
                        />
                    )}
                    <FormNumberInput
                        name="end_mileage"
                        required
                        label={t("table.end_mileage")}
                        control={control}
                        registerOptions={{
                            min: {
                                value: item?.start_mileage || 0,
                                message: t("trips.finish.min_end_mileage", { value: item?.start_mileage || 0 }),
                            },
                        }}
                    />
                    <FormNumberInput
                        name="end_fuel"
                        label={t("trips.finish.remaining_fuel", { unit: fuelUnit })}
                        required
                        decimalScale={2}
                        allowNegative={false}
                        control={control}
                    />
                </div>

                <FinishEndImage endImage={endImage} endMileage={endMileage} control={control} onRemove={() => removeImage("end_mileage_image")} />

        </>
    )

    return (
        <div className="max-h-[80vh] overflow-y-auto pr-2 pl-2 no-scrollbar-x">
            {!isKassaV2 && !ordersLoading && totalOrders > 0 && (
                <SalaryStatusBanner canFinish={canFinish} paidOrders={paidOrders} totalOrders={totalOrders} unpaidCount={unpaidOrders.length} goToSalaryPage={goToSalaryPage} />
            )}
            <form onSubmit={handleSubmit((v) => onSubmit(v))} className="space-y-3">
                {isKassaV2 ? (
                    <KassaCloseSection tripId={item?.id} onChange={setKassa} tech={techFields} closeDate={closeDate} onCloseDateChange={setCloseDate} />
                ) : (
                    <div className="space-y-3">{techFields}</div>
                )}

                {unconfirmed ? (
                    <UnconfirmedWarning count={unconfirmed} closing={closing} onForce={handleSubmit((v) => onSubmit(v, true))} />
                ) : null}

                <div className="flex justify-end">
                    <Button loading={closing} disabled={!canFinish}>
                        {isKassaV2 ? (kassa?.settle ? t("trips.finish.finish_and_send") : t("actions.finish")) : t("actions.save")}
                    </Button>
                </div>
            </form>
        </div>
    )
}
