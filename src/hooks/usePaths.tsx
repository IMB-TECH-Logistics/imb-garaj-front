import { moduleOfCode, useUser, useWarehouseOwner } from "@/constants/useUser"
import { useDocumentAlerts } from "@/hooks/use-document-alerts"
import { useTechCheckAlerts } from "@/hooks/use-tech-check-alerts"
import { useNoPriceAlerts } from "@/hooks/use-no-price-alerts"
import { useLocation } from "@tanstack/react-router"
import { useMemo } from "react"
import { useTranslation } from "react-i18next"
import { GUARDED_EXTRA, GUARDED_PATTERNS, collectLeafPaths, collectPaths, filterMenuItems, findChildPaths, matches, removeDisabledItems, removeOwnerOnly, withBadges } from "./menu-utils"
import type { MenuItem } from "./menu-utils"
import { buildMenuItems } from "./menu-build"

export const usePaths = () => {
    const { pathname } = useLocation()
    const { actions, data, isLoading } = useUser()

    const safeActions: string[] = useMemo(() => actions ?? [], [actions])
    const isSuperuser = data?.is_superuser

    const items = useItems()
    const knownPaths = useKnownPaths()
    const disabledModules = data?.disabled_modules

    const isWarehouseOwner = useWarehouseOwner()

    const enabledItems = useMemo(
        () =>
            removeOwnerOnly(
                disabledModules?.length
                    ? removeDisabledItems(items, disabledModules)
                    : items,
                isWarehouseOwner,
            ),
        [items, disabledModules, isWarehouseOwner],
    )

    const { count: documentAlerts } = useDocumentAlerts()
    const { count: techCheckAlerts } = useTechCheckAlerts()
    const { count: noPriceAlerts } = useNoPriceAlerts()

    const filteredItems = useMemo(
        () =>
            withBadges(
                isSuperuser
                    ? enabledItems
                    : filterMenuItems(enabledItems, safeActions),
                { "/documents": documentAlerts, "/technic-check": techCheckAlerts, "/route-configs": noPriceAlerts },
            ),
        [enabledItems, safeActions, isSuperuser, documentAlerts, techCheckAlerts, noPriceAlerts],
    )

    const childPaths = useMemo(
        () => findChildPaths(filteredItems, pathname),
        [filteredItems, pathname],
    )

    const allowedPaths = useMemo(
        () => collectPaths(filteredItems),
        [filteredItems],
    )

    const deniedPaths = useMemo(
        () =>
            knownPaths.filter(
                (path) => !allowedPaths.some((allowed) => allowed === path),
            ),
        [knownPaths, allowedPaths],
    )

    const firstAllowedPath = useMemo(
        () => collectLeafPaths(filteredItems)[0],
        [filteredItems],
    )

    // Faqat menyuda bor, lekin ruxsat berilmagan sahifalar to'siladi. Tafsilot
    // sahifalari (masalan /truck-detail/9) menyuda yo'q — ularni API o'zi
    // qo'riqlaydi, bu yerda ularni noto'g'ri to'sib qo'ymaymiz.
    const isDeniedPath = useMemo(
        () => (pathname: string) => {
            if (isLoading || !data) return false

            const extra = Object.entries(GUARDED_EXTRA).find(([path]) =>
                matches(pathname, path),
            )
            const toGroups = (raw: string | string[] | string[][]): string[][] =>
                Array.isArray(raw) ?
                    Array.isArray(raw[0]) ? (raw as string[][]) : [raw as string[]]
                :   [[raw]]
            const groups: string[][] = [
                ...(extra ? toGroups(extra[1]) : []),
                ...GUARDED_PATTERNS.filter(([re]) => re.test(pathname)).flatMap(([, g]) => g),
            ]
            if (groups.length > 0) {
                const groupDisabled = (codes: string[]) =>
                    codes.every((c) => disabledModules?.includes(moduleOfCode(c)))
                if (groups.some(groupDisabled)) return true
                if (!isSuperuser) {
                    return groups.some((codes) => !codes.some((c) => safeActions.includes(c)))
                }
            }

            if (allowedPaths.some((path) => matches(pathname, path))) return false
            return deniedPaths.some((path) => matches(pathname, path))
        },
        [allowedPaths, deniedPaths, isSuperuser, isLoading, data, safeActions, disabledModules],
    )

    return {
        childPaths,
        filteredItems,
        allowedPaths,
        firstAllowedPath,
        isDeniedPath,
        isLoadingPermissions: isLoading || !data,
    }
}


const ALL_FEATURES_ON = { kassaV2: false, kontragentOn: true, bankOn: true, finReportOn: true }

export const useItems = () => {
    const { t } = useTranslation()
    const { data: me } = useUser()
    const kassaV2 = me?.kassa_mode === "driver_cash" && me?.kassa_version === 2
    const kassaDriverCash = me?.kassa_mode === "driver_cash"
    const investorsV1 = me?.investor_version === 1 || import.meta.env.VITE_INVESTORS_V1 === "1"
    const kontragentOn = investorsV1 || !!me?.kontragent_enabled
    const bankOn = !!me?.bank_enabled
    // Moliyaviy hisobot bo'limi faqat yangi moliya rejimidagi firmada (hozir Izumi).
    // VST (investor_version=1) da backend kontragent_enabled=true qaytaradi — shuning uchun alohida yopamiz.
    const finReportOn = !investorsV1 && !!me?.kontragent_enabled
    return useMemo<MenuItem[]>(
        () => buildMenuItems(t, { kassaV2, kassaDriverCash, investorsV1, kontragentOn, bankOn, finReportOn }),
        [t, kassaV2, kassaDriverCash, investorsV1, kontragentOn, bankOn, finReportOn],
    )
}

// Menyu rejimidan qat'i nazar mavjud barcha sahifa yo'llari
export const useKnownPaths = () => {
    const { t } = useTranslation()
    return useMemo(
        () => [
            ...new Set([
                ...collectPaths(buildMenuItems(t, { ...ALL_FEATURES_ON, investorsV1: true })),
                ...collectPaths(buildMenuItems(t, { ...ALL_FEATURES_ON, investorsV1: false })),
            ]),
        ],
        [t],
    )
}

export { filterMenuItems } from "./menu-utils"
export type { MenuItem } from "./menu-utils"
export { buildMenuItems } from "./menu-build"
