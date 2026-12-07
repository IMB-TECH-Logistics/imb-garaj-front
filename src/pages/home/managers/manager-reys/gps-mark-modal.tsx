import Modal from "@/components/custom/modal"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { MANAGERS_ORDERS, MANAGERS_TRIPS } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { usePost } from "@/hooks/usePost"
import type { ManagerOrders } from "@/types/managers"
import { OSM_STYLE } from "@/pages/home/settings/locations/tables/table-detail/regions/zone-map"
import { useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"
import "maplibre-gl/dist/maplibre-gl.css"
import { useEffect, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import Map, { Layer, Marker, NavigationControl, Source, type MapRef } from "react-map-gl/maplibre"
import { toast } from "sonner"

export const GPS_MARK_MODAL_KEY = `${MANAGERS_ORDERS}-gps-mark`

type Stop = {
    index: number
    start: string
    end: string
    minutes: number
    lat: number
    lng: number
    load_km: number | null
    unload_km: number | null
}
type City = { name: string; lat: number; lng: number }
type Times = { started: string | null; loading: string | null; in_transit: string | null; unloading: string | null; completed: string | null }
type MarkData = {
    order: number
    route: string
    from: string
    to: string
    load_city: City | null
    unload_city: City | null
    times: Times
    track: [number, number][]
    stops: Stop[]
    suggestion: { load: number | null; unload: number | null; reason: string | null } | null
}
type MarkPlan = { times: Times; old: Times; km: number | null; warnings: string[]; errors: string[]; applied: boolean }

const LOAD_COLOR = "#16a34a"
const UNLOAD_COLOR = "#dc2626"
const TRACK_COLOR = "#2563eb"
const FIELDS: (keyof Times)[] = ["loading", "in_transit", "unloading", "completed"]

const fmt = (value?: string | null) => {
    if (!value) return "—"
    const date = new Date(value)
    return isNaN(date.getTime()) ? "—" : format(date, "dd.MM HH:mm")
}

const errorText = (error: unknown, fallback: string) => {
    const data = (error as { response?: { data?: { errors?: string[]; detail?: string } } } | null | undefined)?.response?.data
    if (Array.isArray(data?.errors) && data.errors.length) return data.errors.join("; ")
    return data?.detail || fallback
}

function StopPin({ label, color, active }: { label: string; color: string; active: boolean }) {
    return (
        <div
            className="flex h-6 min-w-6 cursor-pointer items-center justify-center rounded-full border-2 border-white px-1 text-xs font-semibold text-white shadow"
            style={{ background: color, transform: active ? "scale(1.25)" : undefined }}
        >
            {label}
        </div>
    )
}

function CityPin({ name, color }: { name: string; color: string }) {
    return (
        <div className="rounded border bg-white/90 px-1.5 py-0.5 text-xs font-medium shadow-sm" style={{ borderColor: color, color }}>
            {name}
        </div>
    )
}

/** Reys yuklash/tushirish joyini GPS to'xtashlaridan menejer o'zi belgilaydi. */
export function GpsMarkModal({ order }: { order: ManagerOrders | null }) {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const { closeModal, isOpen } = useModal(GPS_MARK_MODAL_KEY)
    const mapRef = useRef<MapRef | null>(null)
    const listRef = useRef<HTMLDivElement | null>(null)
    const [range, setRange] = useState<{ date_from?: string; date_to?: string }>({})
    const [draft, setDraft] = useState<{ date_from?: string; date_to?: string }>({})
    const [load, setLoad] = useState<number | null>(null)
    const [unload, setUnload] = useState<number | null>(null)
    const [focus, setFocus] = useState<number | null>(null)
    const [plan, setPlan] = useState<MarkPlan | null>(null)
    const [planError, setPlanError] = useState<string | null>(null)
    const [confirmed, setConfirmed] = useState(false)
    const { mutate: preview, isPending: previewing } = usePost<unknown, MarkPlan>({})
    const { mutate: save, isPending: saving } = usePost({})

    const url = `${MANAGERS_ORDERS}/${order?.id}/gps-mark`
    const { data, isFetching, error } = useGet<MarkData>(url, {
        params: range,
        enabled: isOpen && !!order?.id,
        options: { staleTime: 0, gcTime: 0, retry: false },
    })

    useEffect(() => {
        if (!isOpen) return
        setRange({})
        setDraft({})
        setPlan(null)
        setLoad(null)
        setUnload(null)
    }, [isOpen, order?.id])

    useEffect(() => {
        if (!data) return
        setDraft({ date_from: data.from, date_to: data.to })
        setLoad(data.suggestion?.load ?? null)
        setUnload(data.suggestion?.unload ?? null)
        setFocus(null)
        const points = [...data.track, ...data.stops.map((s) => [s.lat, s.lng] as [number, number])]
        if (data.load_city) points.push([data.load_city.lat, data.load_city.lng])
        if (data.unload_city) points.push([data.unload_city.lat, data.unload_city.lng])
        if (!points.length) return
        const lats = points.map((p) => p[0])
        const lngs = points.map((p) => p[1])
        const fit = () =>
            mapRef.current?.fitBounds(
                [
                    [Math.min(...lngs), Math.min(...lats)],
                    [Math.max(...lngs), Math.max(...lats)],
                ],
                { padding: 40, duration: 0, maxZoom: 13 },
            )
        if (mapRef.current) fit()
        else setTimeout(fit, 300)
    }, [data])

    const stopOf = (index: number | null) => (index == null ? undefined : data?.stops.find((s) => s.index === index))
    const loadStop = stopOf(load)
    const unloadStop = stopOf(unload)
    const body = (apply: boolean, force = false) => ({
        load: loadStop && { start: loadStop.start, end: loadStop.end, lat: loadStop.lat, lng: loadStop.lng },
        unload: unloadStop && { start: unloadStop.start, end: unloadStop.end, lat: unloadStop.lat, lng: unloadStop.lng },
        apply,
        force,
    })

    useEffect(() => {
        setPlan(null)
        setPlanError(null)
        setConfirmed(false)
        if (!order?.id || !loadStop || !unloadStop) return
        preview(url, body(false), {
            onSuccess: (res: MarkPlan) => setPlan(res),
            onError: (e: unknown) => setPlanError(errorText(e, t("gps_mark.error"))),
        })
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [load, unload, data])

    const onSave = () => {
        if (!plan) return
        save(url, body(true, plan.warnings.length > 0), {
            onSuccess: () => {
                toast.success(t("gps_mark.saved"))
                queryClient.invalidateQueries({ queryKey: [MANAGERS_ORDERS] })
                queryClient.invalidateQueries({ queryKey: [MANAGERS_TRIPS] })
                closeModal()
            },
            onError: (e: unknown) => setPlanError(errorText(e, t("gps_mark.error"))),
        })
    }

    const pick = (stop: Stop) => {
        setFocus(stop.index)
        listRef.current?.querySelector(`[data-stop="${stop.index}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" })
    }

    const trackGeo = useMemo(
        () => ({
            type: "Feature" as const,
            properties: {},
            geometry: { type: "LineString" as const, coordinates: (data?.track ?? []).map(([lat, lng]) => [lng, lat]) },
        }),
        [data?.track],
    )

    const hours = (minutes: number) => {
        const h = Math.floor(minutes / 60)
        const m = minutes % 60
        return h ? t("gps_mark.duration_h", { h, m }) : t("gps_mark.duration_m", { m })
    }
    const km = (value: number | null, city?: City | null) =>
        value == null || !city ? null : value < 1 ? t("gps_mark.in_city", { city: city.name }) : t("gps_mark.km_from", { km: Math.round(value), city: city.name })

    const blocked = !plan || plan.errors.length > 0 || (plan.warnings.length > 0 && !confirmed)

    return (
        <Modal size="max-w-6xl" modalKey={GPS_MARK_MODAL_KEY} titleInChildren>
            <div className="flex flex-col gap-3">
                <DialogHeader>
                    <DialogTitle className="font-normal">{t("gps_mark.title")}</DialogTitle>
                    <DialogDescription>
                        {data?.route ?? `${order?.loading_name ?? ""} → ${order?.unloading_name ?? ""}`}{" "}
                        <span className="text-muted-foreground">#{order?.id}</span> — {t("gps_mark.hint")}
                    </DialogDescription>
                </DialogHeader>

                <div className="flex flex-wrap items-end gap-2 text-sm">
                    <label className="flex flex-col gap-1">
                        <span className="text-muted-foreground">{t("gps_mark.from")}</span>
                        <Input type="date" className="h-9 w-40" value={draft.date_from ?? ""} onChange={(e) => setDraft((d) => ({ ...d, date_from: e.target.value }))} />
                    </label>
                    <label className="flex flex-col gap-1">
                        <span className="text-muted-foreground">{t("gps_mark.to")}</span>
                        <Input type="date" className="h-9 w-40" value={draft.date_to ?? ""} onChange={(e) => setDraft((d) => ({ ...d, date_to: e.target.value }))} />
                    </label>
                    <Button type="button" variant="outline" loading={isFetching} onClick={() => setRange({ ...draft })}>
                        {t("gps_mark.show")}
                    </Button>
                    {data && (
                        <span className="text-muted-foreground">
                            {t("gps_mark.stops_count", { count: data.stops.length })}
                            {data.suggestion?.load != null && data.suggestion?.unload != null && ` · ${t("gps_mark.suggested")}`}
                        </span>
                    )}
                </div>

                {error && <p className="text-sm text-destructive">{errorText(error, t("gps_mark.error"))}</p>}
                {isFetching && !data && <p className="text-sm text-muted-foreground">{t("gps_mark.loading")}</p>}

                <div className="grid gap-3 md:grid-cols-[1.3fr_1fr]">
                    <div className="h-[50vh] overflow-hidden rounded-md border">
                        <Map
                            ref={mapRef}
                            initialViewState={{ latitude: 41.31, longitude: 69.28, zoom: 6 }}
                            mapStyle={OSM_STYLE as never}
                            style={{ width: "100%", height: "100%" }}
                        >
                            <NavigationControl position="top-right" showCompass={false} />
                            {!!data?.track.length && (
                                <Source id="gps-mark-track" type="geojson" data={trackGeo}>
                                    <Layer id="gps-mark-track-line" type="line" paint={{ "line-color": TRACK_COLOR, "line-width": 3, "line-opacity": 0.7 }} />
                                </Source>
                            )}
                            {data?.load_city && (
                                <Marker latitude={data.load_city.lat} longitude={data.load_city.lng} anchor="bottom">
                                    <CityPin name={data.load_city.name} color={LOAD_COLOR} />
                                </Marker>
                            )}
                            {data?.unload_city && (
                                <Marker latitude={data.unload_city.lat} longitude={data.unload_city.lng} anchor="bottom">
                                    <CityPin name={data.unload_city.name} color={UNLOAD_COLOR} />
                                </Marker>
                            )}
                            {data?.stops.map((stop) => {
                                const color = stop.index === load ? LOAD_COLOR : stop.index === unload ? UNLOAD_COLOR : "#64748b"
                                return (
                                    <Marker
                                        key={stop.index}
                                        latitude={stop.lat}
                                        longitude={stop.lng}
                                        onClick={(e) => {
                                            e.originalEvent.stopPropagation()
                                            pick(stop)
                                        }}
                                    >
                                        <StopPin label={String(stop.index + 1)} color={color} active={focus === stop.index} />
                                    </Marker>
                                )
                            })}
                        </Map>
                    </div>

                    <div ref={listRef} className="max-h-[50vh] overflow-auto rounded-md border">
                        {data && !data.stops.length && <p className="p-3 text-sm text-muted-foreground">{t("gps_mark.no_stops")}</p>}
                        {data?.stops.map((stop) => {
                            const isLoad = stop.index === load
                            const isUnload = stop.index === unload
                            return (
                                <div
                                    key={stop.index}
                                    data-stop={stop.index}
                                    className={`flex items-start gap-2 border-b p-2 text-sm last:border-b-0 ${focus === stop.index ? "bg-muted" : ""} ${isLoad ? "bg-green-600/10" : isUnload ? "bg-red-600/10" : ""}`}
                                    onMouseEnter={() => setFocus(stop.index)}
                                >
                                    <span className="mt-0.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-slate-500 px-1 text-xs font-semibold text-white">
                                        {stop.index + 1}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <div className="font-medium">
                                            {fmt(stop.start)} – {fmt(stop.end)} <span className="font-normal text-muted-foreground">({hours(stop.minutes)})</span>
                                        </div>
                                        <div className="text-xs text-muted-foreground">
                                            {[km(stop.load_km, data.load_city), km(stop.unload_km, data.unload_city)].filter(Boolean).join(" · ")}
                                        </div>
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant={isLoad ? "default" : "outline"}
                                            className={`h-7 px-2 text-xs ${isLoad ? "bg-green-600 hover:bg-green-700" : ""}`}
                                            onClick={() => {
                                                setLoad(isLoad ? null : stop.index)
                                                if (isUnload) setUnload(null)
                                            }}
                                        >
                                            {t("gps_mark.mark_load")}
                                        </Button>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant={isUnload ? "default" : "outline"}
                                            className={`h-7 px-2 text-xs ${isUnload ? "bg-red-600 hover:bg-red-700" : ""}`}
                                            onClick={() => {
                                                setUnload(isUnload ? null : stop.index)
                                                if (isLoad) setLoad(null)
                                            }}
                                        >
                                            {t("gps_mark.mark_unload")}
                                        </Button>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </div>

                {(!loadStop || !unloadStop) && data && <p className="text-sm text-muted-foreground">{t("gps_mark.choose")}</p>}
                {previewing && <p className="text-sm text-muted-foreground">{t("gps_mark.calculating")}</p>}
                {planError && <p className="text-sm text-destructive">{planError}</p>}

                {plan && (
                    <div className="flex flex-col gap-2 rounded-md border p-3 text-sm">
                        <div className="flex flex-wrap gap-x-6 gap-y-1">
                            {FIELDS.map((field) => (
                                <div key={field}>
                                    <span className="text-muted-foreground">{t(`gps_mark.${field === "loading" ? "loading_label" : field}`)}: </span>
                                    {plan.old[field] && plan.old[field] !== plan.times[field] && <s className="mr-1 text-muted-foreground">{fmt(plan.old[field])}</s>}
                                    <b>{fmt(plan.times[field])}</b>
                                </div>
                            ))}
                            <div>
                                <span className="text-muted-foreground">km: </span>
                                <b>{plan.km != null ? Math.round(plan.km) : "—"}</b>
                            </div>
                        </div>
                        {plan.errors.map((msg) => (
                            <p key={msg} className="text-destructive">{msg}</p>
                        ))}
                        {plan.warnings.length > 0 && (
                            <div className="flex flex-col gap-1 rounded bg-amber-500/10 p-2">
                                {plan.warnings.map((msg) => (
                                    <span key={msg} className="text-amber-700">⚠ {msg}</span>
                                ))}
                                <label className="mt-1 flex items-center gap-2">
                                    <Checkbox checked={confirmed} onCheckedChange={(v) => setConfirmed(!!v)} />
                                    {t("gps_mark.confirm")}
                                </label>
                            </div>
                        )}
                    </div>
                )}

                <DialogFooter>
                    <Button type="button" variant="outline" onClick={closeModal}>
                        {t("actions.cancel")}
                    </Button>
                    <Button type="button" disabled={blocked || saving} loading={saving} onClick={onSave}>
                        {t("gps_mark.save")}
                    </Button>
                </DialogFooter>
                {data?.suggestion?.reason && load == null && (
                    <Badge variant="outline" className="self-start">{data.suggestion.reason}</Badge>
                )}
            </div>
        </Modal>
    )
}
