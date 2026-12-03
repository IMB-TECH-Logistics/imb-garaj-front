import { useTranslation } from "react-i18next"
import { Badge } from "@/components/ui/badge"
import { formatMoney } from "@/lib/format-money"
import { Link, useLocation } from "@tanstack/react-router"
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from "../ui/breadcrumb"
import { Fragment, ReactNode, useMemo } from "react"
import { useItems } from "@/hooks/usePaths"
import { useGlobalStore } from "@/store/global-store"

type BreadcrumbEntry = {
    labelKey: string
    path?: string | undefined
    /** Key to resolve dynamic path from global store */
    storeKey?: string | undefined
    /** Build path from stored value */
    buildPath?: ((storedValue: unknown) => string | undefined) | undefined
}

// Explicit breadcrumb trails for nested routes.
// More specific paths must come first.
const nestedBreadcrumbs: { prefix: string; trail: BreadcrumbEntry[] }[] = [
    {
        prefix: "/manager-trips/manager-reys",
        trail: [
            { labelKey: "nav.vehicles", path: "/managers" },
            {
                labelKey: "page.turnovers",
                storeKey: "manager-trips-vehicle-id",
                buildPath: (vehicleId) =>
                    vehicleId ? `/manager-trips/${vehicleId}` : undefined,
            },
            { labelKey: "nav.flights" },
        ],
    },
    {
        prefix: "/manager-trips",
        trail: [
            { labelKey: "nav.vehicles", path: "/managers" },
            { labelKey: "page.turnovers" },
        ],
    },
    {
        prefix: "/truck-detail",
        trail: [{ labelKey: "nav.investor", path: "/truck" }],
    },
    {
        prefix: "/orders",
        trail: [
            { labelKey: "nav.investor", path: "/truck" },
            { labelKey: "ui.breadcrumbs.orders" },
        ],
    },
]

export function useBreadcrumbs() {
    const { pathname } = useLocation()
    const { t } = useTranslation()
    const items = useItems()
    const dataMap = useGlobalStore((state) => state.dataMap)

    return useMemo(() => {
        // Check explicit nested configs first (most specific prefix wins)
        for (const config of nestedBreadcrumbs) {
            if (
                pathname === config.prefix ||
                pathname.startsWith(config.prefix + "/")
            ) {
                return config.trail.map((entry) => {
                    const label = t(entry.labelKey)
                    if (entry.buildPath && entry.storeKey) {
                        const storedValue = dataMap[entry.storeKey]
                        const resolved = entry.buildPath(storedValue)
                        return { ...entry, label, path: resolved }
                    }
                    return { ...entry, label }
                })
            }
        }

        // Auto-derive from menu items for any other nested paths
        for (const group of items) {
            if (group.items) {
                for (const item of group.items) {
                    const isNestedViaExtra = item.extraPaths?.some(
                        (p) =>
                            pathname.startsWith(p + "/") &&
                            pathname !== item.path,
                    )
                    if (isNestedViaExtra) {
                        return [
                            {
                                label: group.label,
                                path:
                                    group.items?.[0]?.path || group.path,
                            },
                        ]
                    }
                }
            }
        }

        return []
    }, [pathname, items, dataMap, t])
}

/**
 * Inline breadcrumb for page headers.
 * Renders the breadcrumb trail with optional trailing content (badge, name, etc.)
 */
const withCount = (label: string, count?: number | null) =>
    count != null ? (
        <span className="inline-flex items-center gap-1.5">
            {label}
            <Badge>{formatMoney(count)}</Badge>
        </span>
    ) : label

export function InlineBreadcrumb({ trailing, counts }: { trailing?: ReactNode | undefined; counts?: (number | null | undefined)[] | undefined }) {
    const trail = useBreadcrumbs()

    if (trail.length === 0) return null

    return (
        <Breadcrumb>
            <BreadcrumbList className="flex-nowrap text-base">
                {trail.map((item, index) => {
                    const isLast = index === trail.length - 1
                    return (
                        <Fragment key={index}>
                            <BreadcrumbItem>
                                {item.path ? (
                                    <BreadcrumbLink
                                        asChild
                                        className={
                                            isLast
                                                ? "text-foreground font-medium text-base"
                                                : "text-base text-muted-foreground"
                                        }
                                    >
                                        <Link to={item.path}>
                                            {withCount(item.label, counts?.[index])}
                                        </Link>
                                    </BreadcrumbLink>
                                ) : (
                                    <BreadcrumbPage
                                        className={
                                            isLast
                                                ? "font-medium text-base"
                                                : "font-normal text-base text-muted-foreground"
                                        }
                                    >
                                        {withCount(item.label, counts?.[index])}
                                    </BreadcrumbPage>
                                )}
                            </BreadcrumbItem>
                            {(!isLast || trailing) && (
                                <BreadcrumbSeparator />
                            )}
                        </Fragment>
                    )
                })}
                {trailing && (
                    <BreadcrumbItem className="text-base text-primary font-medium">
                        {trailing}
                    </BreadcrumbItem>
                )}
            </BreadcrumbList>
        </Breadcrumb>
    )
}

/**
 * Standalone breadcrumb shown above page content (used in _main layout).
 */
export function PageBreadcrumb() {
    const trail = useBreadcrumbs()

    if (trail.length === 0) return null

    return (
        <Breadcrumb className="mb-4">
            <BreadcrumbList>
                {trail.map((item, index) => {
                    const isLast = index === trail.length - 1
                    return (
                        <Fragment key={index}>
                            <BreadcrumbItem>
                                {item.path ? (
                                    <BreadcrumbLink
                                        asChild
                                        className={
                                            isLast
                                                ? "text-foreground font-medium"
                                                : undefined
                                        }
                                    >
                                        <Link to={item.path}>
                                            {item.label}
                                        </Link>
                                    </BreadcrumbLink>
                                ) : (
                                    <BreadcrumbPage
                                        className={
                                            isLast
                                                ? "font-medium"
                                                : "font-normal text-muted-foreground"
                                        }
                                    >
                                        {item.label}
                                    </BreadcrumbPage>
                                )}
                            </BreadcrumbItem>
                            {!isLast && <BreadcrumbSeparator />}
                        </Fragment>
                    )
                })}
            </BreadcrumbList>
        </Breadcrumb>
    )
}
