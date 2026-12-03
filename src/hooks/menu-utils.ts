import { moduleOfCode } from "@/constants/useUser"
import { ReactNode } from "react"

export interface MenuItem {
    label: string
    icon?: ReactNode | undefined
    path: string
    items?: MenuItem[] | undefined
    pending?: boolean | undefined
    allowKey?: string | undefined
    allowKeys?: string[] | undefined
    alwaysShow?: boolean | undefined
    extraPaths?: string[] | undefined
    badge?: number | undefined
    ownerOnly?: boolean | undefined
}

export const filterMenuItems = (
    items: MenuItem[],
    allowedModules: string[],
): MenuItem[] => {
    return items.reduce<MenuItem[]>((acc, item) => {
        const filteredItem: MenuItem = { ...item }

        if (item.items) {
            filteredItem.items = filterMenuItems(item.items, allowedModules)
            if (filteredItem.items.length > 0) {
                filteredItem.path = filteredItem.items[0]!.path
            }
        }

        const isAllowed =
            item.alwaysShow ||
            (item.allowKey && allowedModules.includes(item.allowKey)) ||
            (item.allowKeys && item.allowKeys.some((k) => allowedModules.includes(k))) ||
            (filteredItem.items && filteredItem.items.length > 0)

        if (isAllowed) {
            acc.push(filteredItem)
        }

        return acc
    }, [])
}

const removeDisabledItems = (
    items: MenuItem[],
    disabledModules: string[],
): MenuItem[] =>
    items.reduce<MenuItem[]>((acc, item) => {
        const keys = [
            ...(item.allowKey ? [item.allowKey] : []),
            ...(item.allowKeys ?? []),
        ]
        if (
            keys.length > 0 &&
            keys.every((key) => disabledModules.includes(moduleOfCode(key)))
        ) {
            return acc
        }
        if (item.items) {
            const children = removeDisabledItems(item.items, disabledModules)
            if (children.length === 0) return acc
            acc.push({ ...item, items: children })
            return acc
        }
        acc.push(item)
        return acc
    }, [])

const removeOwnerOnly = (items: MenuItem[], isOwner: boolean): MenuItem[] =>
    isOwner ?
        items
    :   items
            .filter((item) => !item.ownerOnly)
            .map((item) =>
                item.items ?
                    { ...item, items: removeOwnerOnly(item.items, isOwner) }
                :   item,
            )

const matchesPath =(pathname: string, item: MenuItem): boolean => {
    if (pathname === item.path || pathname.startsWith(item.path + "/")) {
        return true
    }
    if (item.extraPaths) {
        return item.extraPaths.some(
            (p) => pathname === p || pathname.startsWith(p + "/"),
        )
    }
    return false
}

const findChildPaths = (items: MenuItem[], pathname: string): MenuItem[] => {
    for (const item of items) {
        if (matchesPath(pathname, item)) {
            return item.items ?? []
        }

        if (item.items) {
            const hasMatchingChild = item.items.some((subItem) =>
                matchesPath(pathname, subItem),
            )
            if (hasMatchingChild) {
                return item.items
            }

            const found = findChildPaths(item.items, pathname)
            if (found.length > 0) {
                return found
            }
        }
    }

    return []
}

const collectPaths = (items: MenuItem[]): string[] =>
    items.flatMap((item) => [
        item.path,
        ...(item.extraPaths ?? []),
        ...(item.items ? collectPaths(item.items) : []),
    ])

const collectLeafPaths = (items: MenuItem[]): string[] =>
    items.flatMap((item) =>
        item.items && item.items.length > 0
            ? collectLeafPaths(item.items)
            : [item.path],
    )

const withBadges = (
    items: MenuItem[],
    badges: Record<string, number>,
): MenuItem[] =>
    items.map((item) => {
        if (item.items?.length) {
            const children = withBadges(item.items, badges)
            const total = children.reduce((sum, c) => sum + (c.badge ?? 0), 0)
            return { ...item, items: children, badge: total || undefined }
        }
        return { ...item, badge: badges[item.path] || undefined }
    })

const matches = (pathname: string, path: string) =>
    pathname === path || pathname.startsWith(path + "/")

// Menyuda yo'q yo'llar: kalitlardan biri bo'lsa ochiladi (backend permission_codes GET bilan bir xil).
// Qiymat: bitta kalit | kalitlardan biri | [[guruh1], [guruh2]] — HAR guruhdan kamida bittasi kerak.
const GUARDED_EXTRA: Record<string, string | string[] | string[][]> = {
    "/trip": "manager_flights_view",
    "/orders": "manager_flights_view",
    "/dashboard": "financial_result_view",
    "/truck-detail": "financial_result_view",
    // RunOrderListView GET: manager_flights_view/control yoki accounting_view/control
    "/flights": ["manager_flights_view", "manager_flights_control", "accounting_view", "accounting_control"],
    // shared_warehouse UnitViewSet — APP_MODULES bo'yicha warehouse_view
    "/units": "warehouse_view",
    // VehicleCashFlowViewSet (apps.checkout -> manager_cashflow) + selectable/vehicle, selectable/expense-category (_KASSA_MODULES)
    "/vehicle-expenses": ["manager_cashflow_view", "manager_cashflow_control"],
    // Reys kuzatuv sahifasi: yo'l /monitoring/trips/<id>/track/ (monitoring) dan o'qiladi. Reys tafsiloti
    // (/manager/trips/<id>/ — manager_flights) sahifada faqat shu ruxsat bor bo'lsa ko'rsatiladi (G-81=1):
    // faqat monitoring ruxsati bor xodim sahifani ochadi, lekin faqat xaritadagi yo'lni ko'radi.
    "/monitoring/trips": ["monitoring_view", "monitoring_control"],
    // RouteNorm* viewlar apps.monitoring.api.v1.route_norms -> route_norms_view/control (faqat monitoring_view yetmaydi) (GARAJ-05-UI-41)
    "/route-norms": ["route_norms_view", "route_norms_control"],
}

// Prefiks emas, shakl bo'yicha: /trip/<reys>/<buyurtma> sahifasi ikkala tabida ham checkout/order-cashflows/ ni o'qiydi
// (OrderCashFlowViewSet GET: manager_cashflow_* yoki accounting_*), /trip/<reys> esa faqat manager_flights.
const GUARDED_PATTERNS: Array<[RegExp, string[][]]> = [
    [
        /^\/trip\/[^/]+\/[^/]+(\/|$)/,
        [
            ["manager_flights_view", "manager_flights_control"],
            ["manager_cashflow_view", "manager_cashflow_control", "accounting_view", "accounting_control"],
        ],
    ],
]

export { GUARDED_EXTRA, collectLeafPaths, collectPaths, findChildPaths, matches, removeDisabledItems, removeOwnerOnly, withBadges, GUARDED_PATTERNS }
