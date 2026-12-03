import { type EmptyLeg } from "./empty-leg-pay-modal"
import type { ListResponse } from '@/types/others'
import type { ManagerOrders } from '@/types/managers'
import type { TFunction } from "i18next"

export const isVirtualRow = (r: ManagerOrders) => {
    const row = r as any
    return !!row.__idle || !!row.__garage || (!!row.__leg && !row.__merged)
}

export type GarageVisit = { id: string; area_name: string | null; entered_at: string; left_at: string | null; minutes: number; waiting: boolean }

type GarageLabels = { inGarage: string; waiting: string; noCargo: string; emptyRun: string }

const rowStart = (r: ManagerOrders) => {
    const row = r as any
    return new Date(row.__start ?? r.loading_time ?? r.pending_time ?? r.date ?? 0).getTime()
}

export const withGarageRows = (
    rows: ManagerOrders[],
    visits: GarageVisit[] | undefined,
    backLegs: EmptyLeg[],
    desc: boolean,
    labels: GarageLabels,
) => {
    const extra = [
        ...backLegs.map(
            (leg) =>
                ({
                    id: -(600_000_000 + (leg.id ?? 0)),
                    __leg: leg,
                    date: leg.start,
                    activity: 0,
                    activity_display: labels.emptyRun,
                    loading_name: leg.from_place,
                    unloading_name: leg.to_place,
                    cargo_type_name: labels.noCargo,
                    loading_time: leg.start,
                    completed_time: leg.end,
                    incomes: [],
                    images: [],
                }) as unknown as ManagerOrders,
        ),
        ...(visits ?? []).map(
            (visit, i) =>
                ({
                    id: -2_000_000_000 - i,
                    __garage: true,
                    date: visit.entered_at,
                    activity: 2,
                    activity_display: visit.waiting ? labels.waiting : labels.inGarage,
                    loading_name: visit.area_name,
                    loading_time: visit.entered_at,
                    completed_time: visit.left_at ?? undefined,
                    incomes: [],
                    images: [],
                }) as unknown as ManagerOrders,
        ),
    ]
    if (!extra.length) return rows
    const out = [...rows]
    for (const row of extra) {
        const at = rowStart(row)
        const index = out.findIndex((r) => (desc ? rowStart(r) < at : rowStart(r) > at))
        out.splice(index === -1 ? out.length : index, 0, row)
    }
    return out
}

export const buildReysRows = ({
    data,
    legs,
    backLegs,
    garageVisits,
    search,
    kind,
    t,
}: {
    data: ListResponse<ManagerOrders> | undefined
    legs: EmptyLeg[] | undefined
    backLegs: EmptyLeg[]
    garageVisits: GarageVisit[] | undefined
    search: any
    kind: string | undefined
    t: TFunction
}): ManagerOrders[] => {
    const list = data?.results ?? []
    if ((search as any).cargo_type || (search as any).client) return list
    const desc0 = !String((search as any).ordering ?? "") || String((search as any).ordering).startsWith("-")
    const garage = (rows: ManagerOrders[], desc: boolean) =>
        withGarageRows(rows, garageVisits, backLegs, desc, {
            inGarage: t("trips.managers.in_garage"),
            waiting: t("trips.managers.in_garage_waiting"),
            noCargo: t("trips.managers.no_cargo"),
            emptyRun: t("trips.managers.empty_run"),
        })
    if (!legs?.length) {
        if (!kind) return garage(list, desc0)
        return kind === "empty" ? withGarageRows(list, [], backLegs, desc0, { inGarage: "", waiting: "", noCargo: t("trips.managers.no_cargo"), emptyRun: t("trips.managers.empty_run") }) : list
    }
    const legKey = (leg: EmptyLeg) => leg.before_order ?? 500_000_000 + (leg.id ?? 0)
    const legRowOf = (leg: EmptyLeg) => ({
        id: -legKey(leg),
        __leg: leg,
        date: leg.start,
        activity: 0,
        activity_display: leg.before_order == null ? t("trips.empty_leg.before_trip") : t("trips.managers.empty_run"),
        loading_name: leg.from_place || t("trips.empty_leg.turnover_start"),
        unloading_name: leg.to_place,
        cargo_type_name: t("trips.managers.no_cargo"),
        loading_time: leg.start,
        completed_time: leg.end,
        incomes: [],
        images: [],
    } as unknown as ManagerOrders)
    const idleRowOf = (leg: EmptyLeg) => ({
        id: -legKey(leg) - 1_000_000_000,
        __idle: true,
        __idleLeg: leg,
        date: leg.idle_start,
        activity: 4,
        activity_display: t("status.idle_stop"),
        loading_name: leg.from_place,
        unloading_name: leg.from_place,
        loading_time: leg.idle_start,
        completed_time: leg.start,
        incomes: [],
        images: [],
    } as unknown as ManagerOrders)
    const byOrder = new Map(legs.filter((l) => l.before_order != null).map((l) => [l.before_order, l]))
    const beforeTripLegs = legs.filter((l) => l.before_order == null)
    const isEmptyRun = (r: ManagerOrders) => r.activity === 1 && r.type === 2
    const emptyRunIds = new Set(list.filter(isEmptyRun).map((r) => r.id))
    const byAfter = new Map(
        legs
            .filter((l) => l.after_order != null && !l.idle_start && emptyRunIds.has(l.after_order))
            .map((l) => [l.after_order, l]),
    )
    const ordering = String((search as any).ordering ?? "")
    const desc = !ordering || ordering.startsWith("-")
    const merge = (r: ManagerOrders) => {
        if (!isEmptyRun(r)) return r
        const before = byOrder.get(r.id)
        const after = byAfter.get(r.id)
        if (!before && !after) return r
        return {
            ...r,
            __legs: [before, after].filter(Boolean),
            __merged: true,
            __start: before?.start,
            loading_name: before?.from_place || r.loading_name,
            unloading_name: after?.to_place || r.unloading_name,
            completed_time: after?.end ?? r.completed_time,
        } as unknown as ManagerOrders
    }
    if (kind) {
        const extra =
            kind === "empty"
                ? legs
                      .filter((l) => l.minutes > 0 && (l.before_order == null || !emptyRunIds.has(l.before_order)) && !(l.after_order != null && emptyRunIds.has(l.after_order)))
                      .map(legRowOf)
                : kind === "idle"
                  ? legs.filter((l) => l.idle_start).map(idleRowOf)
                  : []
        if (kind !== "empty" && kind !== "idle") return list
        const startAt = (r: ManagerOrders) => {
            const row = r as any
            return new Date(row.__start ?? r.loading_time ?? r.pending_time ?? r.date ?? 0).getTime()
        }
        const sorted = [...list.map(merge), ...extra].sort((a, b) => (desc ? startAt(b) - startAt(a) : startAt(a) - startAt(b)))
        return kind === "empty"
            ? withGarageRows(sorted, [], backLegs, desc, { inGarage: "", waiting: "", noCargo: t("trips.managers.no_cargo"), emptyRun: t("trips.managers.empty_run") })
            : sorted
    }
    const out: ManagerOrders[] = []
    if (!desc) out.push(...beforeTripLegs.map(legRowOf))
    for (const r of list) {
        const leg = byOrder.get(r.id)
        const emptyRun = isEmptyRun(r)
        const mergedIntoPrev = !!leg && leg.after_order != null && byAfter.get(leg.after_order) === leg
        const legRow = leg && leg.minutes > 0 && !emptyRun && !mergedIntoPrev && legRowOf(leg)
        const idleRow = leg?.idle_start && idleRowOf(leg)
        const row = merge(r)
        if (!desc) {
            if (idleRow) out.push(idleRow)
            if (legRow) out.push(legRow)
        }
        out.push(row)
        if (desc) {
            if (legRow) out.push(legRow)
            if (idleRow) out.push(idleRow)
        }
    }
    if (desc) out.push(...beforeTripLegs.map(legRowOf))
    return garage(out, desc)
}
