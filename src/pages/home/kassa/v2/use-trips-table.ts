import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { keepPreviousData } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import {
    errorText,
    KassaRequest,
    KassaTrip,
    KV2_REQUESTS,
    KV2_TRIPS,
    Paged,
    useKassaPost,
    useKassaRoles,
    usePeriod,
    useTripSummary,
} from "./api"
import { usePaging } from "./table-utils"
import { KassaRow, requestRow } from "./kassa-rows"
import { DETAIL_MODAL, TRIP_EXP_MODAL } from "./close-detail-modal"
import { looseSearch } from "@/lib/router-search"

// Tor ekranda (<1024px) 270px li amallar ustuni yopishqoq bo'lsa ma'lumot ustunlarini butunlay yopadi (U6-01).
function useMinWidth(px: number) {
    const query = `(min-width: ${px}px)`
    const [ok, setOk] = useState(() => typeof window === "undefined" || window.matchMedia(query).matches)
    useEffect(() => {
        const m = window.matchMedia(query)
        const onChange = () => setOk(m.matches)
        onChange()
        m.addEventListener("change", onChange)
        return () => m.removeEventListener("change", onChange)
    }, [query])
    return ok
}

const TRIP_STATES = ["open", "closed"] as const
type TripState = (typeof TRIP_STATES)[number]
const isTripState = (v: unknown): v is TripState => TRIP_STATES.includes(v as TripState)

export const useTripsTable = () => {
    const { t } = useTranslation()
    const { cashier } = useKassaRoles()
    const wideTable = useMinWidth(1024)
    const period = usePeriod()
    const navigate = useNavigate()
    const paging = usePaging()
    const [plate, setPlate] = useState<string | null>(null)
    // G-96: ochiq/yopilgan filtri; yopilganlar sana bo'yicha (yangisi tepada) — storno qilinadiganini topish uchun
    const [tripState, setTripStateRaw] = useState<TripState | null>(null)
    const setTripState = (v: unknown) => setTripStateRaw(isTripState(v) ? v : null)
    const tripStates = useMemo(
        () => TRIP_STATES.map((v) => ({ id: v, name: t(`fin.kv2.trip_state_${v}`) })),
        [t],
    )
    // 02-PERF-61 / 08-PERF-52: jadval sahifalab olinadi; holat tartibi va mashina filtri serverda
    const { data, isLoading } = useGet<Paged<KassaTrip>>(KV2_TRIPS, {
        params: {
            ...period, page: paging.page ?? 1, page_size: paging.page_size,
            ordering: tripState === "closed" ? undefined : "status",
            plate: plate ?? undefined, state: tripState ?? undefined,
        },
        options: { placeholderData: keepPreviousData },
    })
    const { data: summary } = useTripSummary()
    const plates = useMemo(() => (summary?.plates ?? []).map((v) => ({ id: v, name: v })), [summary?.plates])
    const trips = data?.results
    // Davr yoki mashina filtri o'zgarsa 1-sahifaga qaytamiz (birinchi yuklanish va davr URL ga birinchi marta yozilishi — emas:
    // `?page=2` havolasi saqlanadi)
    const filterKey = `${plate ?? ""}|${period.from_date ?? ""}|${period.to_date ?? ""}|${tripState ?? ""}`
    const prevKey = useRef(filterKey)
    useEffect(() => {
        const prev = prevKey.current
        prevKey.current = filterKey
        const [prevPlate, prevFrom, prevTo, prevState] = prev.split("|")
        // faqat davr birinchi marta URL ga yozilgan bo'lsa (bo'sh -> qiymat) sahifa saqlanadi
        const sameFilters = prevPlate === (plate ?? "") && prevState === (tripState ?? "")
        if (prev === filterKey || (sameFilters && prevFrom === "" && prevTo === "")) return
        navigate({ search: looseSearch((prev: Record<string, unknown>) => ({ ...prev, page: undefined })) })
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filterKey])
    const { mutate: postReq, isPending: posting } = useKassaPost()
    const unreject = (q: KassaRequest) =>
        postReq(`${KV2_REQUESTS}/${q.id}/unreject`, {}, {
            onSuccess: () => toast.success(t("fin.kv2.unreject_done")),
            onError: (e: unknown) => toast.error(errorText(e)),
        })
    const detailModal = useModal(DETAIL_MODAL)
    const [detail, setDetail] = useState<KassaRow | null>(null)
    const expModal = useModal(TRIP_EXP_MODAL)
    const [expTrip, setExpTrip] = useState<KassaTrip | null>(null)
    const openDetail = (tr: KassaTrip) => {
        if (!tr.close_request) {
            setExpTrip(tr)
            expModal.openModal()
            return
        }
        setDetail(requestRow(tr.close_request))
        detailModal.openModal()
    }

    return {
        cashier, wideTable, plate, setPlate, plates, tripState, setTripState, tripStates, data, isLoading, trips,
        posting, unreject, detail, expTrip, openDetail,
    }
}
