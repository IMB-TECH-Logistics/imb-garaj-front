import { useQueryClient } from "@tanstack/react-query"
import { useEffect } from "react"

export function useKassaSync() {
    const queryClient = useQueryClient()
    useEffect(
        () =>
            queryClient.getMutationCache().subscribe((event) => {
                if (event.type !== "updated" || event.action.type !== "success") return
                queryClient.invalidateQueries({
                    predicate: (q) => {
                        const k = String(q.queryKey[0])
                        return k.endsWith("/close-preview") || k.endsWith("/statistic")
                    },
                })
            }),
        [queryClient],
    )

}
