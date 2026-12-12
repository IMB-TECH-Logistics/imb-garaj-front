import { useEffect, useRef } from "react"
import { KassaRequest } from "./api"
import { KassaRow, mergeCloses, requestKindFilter, requestRow } from "./kassa-rows"

type Period = { from_date?: unknown; to_date?: unknown; real?: unknown }

export const kassaTxParams = (group: string | null | undefined, dir: string, kindF: string, vehicle: number | null, byVehicle: boolean) => ({
    dir: group || dir === "all" ? undefined : dir,
    kind: group || kindF === "all" ? undefined : kindF,
    group: group && group !== "all" ? group.split(":")[0] : undefined,
    category: group?.startsWith("in_kontragent:") ? undefined : group?.split(":")[1] || undefined,
    kontragent: group?.startsWith("in_kontragent:") ? group.split(":")[1] : undefined,
    vehicle: byVehicle && vehicle ? vehicle : undefined,
})

export const buildKassaRows = (
    group: string | null | undefined, reqs: KassaRequest[] | undefined, kindF: string, dir: string, results: KassaRow[], closeLabel: string,
): KassaRow[] => {
    const pend = group ? [] : (reqs ?? [])
        .filter((q) => kindF === "all" || requestKindFilter(q) === kindF)
        .map(requestRow)
        .filter((r) => dir === "all" || r.dir === dir)
    const list = [...pend, ...results]
    if (group) return list.map((r) => ({ ...r, close: null }))
    const merged = mergeCloses(list, closeLabel)
    return dir === "all" ? merged : merged.filter((r) => r.dir === dir)
}

// Filtr (dir/kind va `picked` — mashina + kategoriya) yoki davr o'zgarsa 1-sahifaga qaytamiz (N7 aylanmalar jadvalidagidek). Birinchi yuklanish va davr
// URL ga birinchi marta yozilishi — emas (`?page=2` havolasi saqlanadi). Guruh o'zgarishi index.tsx da (jadval qayta yaratiladi).
export const useResetPageOnFilter = (dir: string, kindF: string, picked: string, period: Period, navigate: (o: { search: never }) => void) => {
    const filterKey = `${dir}|${kindF}|${picked.replaceAll("|", "/")}|${period.from_date ?? ""}|${period.to_date ?? ""}|${period.real ?? ""}`
    const prevKey = useRef(filterKey)
    useEffect(() => {
        const prev = prevKey.current
        prevKey.current = filterKey
        const [pDir, pKind, pPicked, pFrom, pTo, pReal] = prev.split("|")
        const [cDir, cKind, cPicked, , , cReal] = filterKey.split("|")
        const periodFirstWrite = pFrom === "" && pTo === "" && pDir === cDir && pKind === cKind && pPicked === cPicked && pReal === cReal
        if (prev === filterKey || periodFirstWrite) return
        navigate({ search: ((s: Record<string, unknown>) => ({ ...s, page: undefined })) as never })
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filterKey])
}
