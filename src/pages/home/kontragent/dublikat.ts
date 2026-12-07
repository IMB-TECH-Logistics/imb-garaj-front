// G-91 (GARAJ-03-BIZ-28): bir xil nomli kontragent - rad emas, tasdiq so'raladi.
// Nom katta-kichik harfsiz va chetdagi bo'shliqsiz solishtiriladi (be dagi dublikat.same_name bilan bir xil).
export const normalizeName = (name: string | null | undefined) => (name ?? "").trim().toLowerCase()

export const sameNameOthers = <T extends { id: number; name: string }>(list: T[], name: string, excludeId?: number) => {
    const key = normalizeName(name)
    if (!key) return []
    return list.filter((k) => k.id !== excludeId && normalizeName(k.name) === key)
}

// STIR berilgan bo'lsa nom tekshirilmaydi: STIR takrorini be o'zi rad etadi.
export const needsNameCheck = (name: string, inn: string, initialName?: string) =>
    !inn.trim() && !!normalizeName(name) && normalizeName(name) !== normalizeName(initialName)
