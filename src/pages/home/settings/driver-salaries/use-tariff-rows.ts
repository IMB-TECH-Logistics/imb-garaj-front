import { useMemo } from "react"
import { routeLabel, type ViloyatTariffRow, type ViloyatTariffsResponse } from "./cols"

export const useTariffRows = (
    data: ViloyatTariffsResponse | undefined,
    viloyat: string | undefined,
    query: string,
    onlyUnpriced: boolean,
) => {
    const order = useMemo(
        () =>
            new Map(
                [...(data?.viloyats ?? []), ...(data?.cities ?? [])].map((v, idx) => [v.id, idx]),
            ),
        [data],
    )
    // shahar → uning viloyati (viloyat filtri shaharlarni ham ko'rsatsin)
    const cityParent = useMemo(
        () => new Map((data?.cities ?? []).map((c) => [c.id, c.viloyat])),
        [data],
    )
    const unpricedTotal = useMemo(
        () => (data?.results ?? []).filter((r) => (r.unpriced_count ?? 0) > 0).length,
        [data],
    )
    const rows = useMemo<ViloyatTariffRow[]>(
        () =>
            (data?.results ?? [])
                .flatMap((r) =>
                    r.from_region === r.to_region
                        ? [{ ...r, id: r.key }]
                        : [
                              { ...r, id: r.key },
                              {
                                  ...r,
                                  id: `${r.key}-r`,
                                  from_region: r.to_region,
                                  from_region_name: r.to_region_name,
                                  to_region: r.from_region,
                                  to_region_name: r.from_region_name,
                              },
                          ],
                )
                .filter((r) => !onlyUnpriced || (r.unpriced_count ?? 0) > 0)
                .filter(
                    (r) =>
                        !viloyat ||
                        String(r.from_region) === viloyat ||
                        String(r.to_region) === viloyat ||
                        String(cityParent.get(r.from_region)) === viloyat ||
                        String(cityParent.get(r.to_region)) === viloyat,
                )
                .filter(
                    (r) =>
                        !query ||
                        routeLabel(r, (name) => name)
                            .toLowerCase()
                            .includes(query),
                )
                .map((r, index) => ({ r, index }))
                .sort(
                    (a, b) =>
                        Number((b.r.unpriced_count ?? 0) > 0) - Number((a.r.unpriced_count ?? 0) > 0) ||
                        Number(a.r.amount == null) - Number(b.r.amount == null) ||
                        (order.get(a.r.from_region) ?? 0) - (order.get(b.r.from_region) ?? 0) ||
                        (order.get(a.r.to_region) ?? 0) - (order.get(b.r.to_region) ?? 0) ||
                        a.index - b.index,
                )
                .map(({ r }) => r),
        [data, viloyat, query, order, onlyUnpriced, cityParent],
    )
    return { rows, unpricedTotal }
}
