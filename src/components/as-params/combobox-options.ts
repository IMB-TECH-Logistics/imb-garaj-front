import { encodeSingle, groupOptionsByName } from "@/lib/tenant-options"

// Xom options (massiv | {results} | {data}) -> tenant bo'yicha guruhlangan, tanlanganlari birinchi turgan ro'yxat.
export function prepareComboboxOptions<T extends object>(
    options: T[],
    labelKey: keyof T,
    valueKey: keyof T,
    currentValue: unknown,
) {
    const rawOptions: T[] = Array.isArray(options)
        ? options
        : Array.isArray((options as { results?: unknown } | undefined)?.results)
          ? (options as { results: T[] }).results
          : Array.isArray((options as { data?: unknown } | undefined)?.data)
            ? (options as { data: T[] }).data
            : []

    const nameGroups = groupOptionsByName(rawOptions, labelKey, valueKey)
    const safeOptions: T[] =
        nameGroups ?
            nameGroups.map(
                (g) =>
                    ({
                        ...g.first,
                        [valueKey]: encodeSingle(g),
                        [labelKey]: g.label,
                    }) as T,
            )
        :   rawOptions

    const selectedOption = safeOptions.find(
        (d) => d[valueKey] == currentValue,
    )

    const sortedOptions = [...safeOptions].sort((a, b) => {
        const isASelected = a[valueKey] == currentValue
        const isBSelected = b[valueKey] == currentValue
        return (
            isASelected === isBSelected ? 0
            : isASelected ? -1
            : 1
        )
    })
    return { selectedOption, sortedOptions }
}
