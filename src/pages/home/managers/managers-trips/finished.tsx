import { Button } from "@/components/ui/button"
import {
    DRIVERS_OVERVIEW,
    MANAGERS_TRIPS,
} from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { useUser } from "@/constants/useUser"
import KassaCloseSection, { KassaCloseState } from "./kassa-close-section"
import { FinishTechFields } from "./finish-tech-fields"
import { useFinishSubmit } from "./use-finish-submit"
import { SalaryStatusBanner, UnconfirmedWarning } from "./finished-parts"
import { GpsMileageHint, useGpsMileage } from "./gps-mileage"
import { useModal } from "@/hooks/useModal"
import { useGlobalStore } from "@/store/global-store"
import { IS_READY } from "@/store/ready-mode"
import { useNavigate, useParams } from "@tanstack/react-router"
import { startOfDay } from "date-fns"
import { useEffect, useMemo, useRef, useState } from "react"
import { finishedResolver, type FinishedOpts } from "@/lib/form-schemas/r10b"
import { useForm } from "react-hook-form"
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
    const endDate = watch("end")
    const gps = useGpsMileage({
        tripId,
        date: (isKassaV2 ? closeDate : endDate) || undefined,
        getEndMileage: () => form.getValues("end_mileage"),
        setEndMileage: (v) => setValue("end_mileage", v as never),
    })

    function removeImage(name: "start_mileage_image" | "end_mileage_image") {
        setValue(name, null)
    }

    const { onSubmit } = useFinishSubmit({ item, closeDate, kassa, isKassaV2, canFinish, unpaidCount: unpaidOrders.length, reset, setClosing, setUnconfirmed })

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
        <FinishTechFields
            control={control}
            item={item}
            isKassaV2={isKassaV2}
            closeDate={closeDate}
            setCloseDate={setCloseDate}
            minEndDate={minEndDate}
            fuelUnit={fuelUnit}
            endImage={endImage}
            endMileage={endMileage}
            onRemoveImage={() => removeImage("end_mileage_image")}
            gpsHint={<GpsMileageHint gps={gps} endMileage={endMileage} />}
        />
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
