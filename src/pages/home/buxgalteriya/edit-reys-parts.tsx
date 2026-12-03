

export type Direction = {
    id: number
    load: number
    load_name: string
    unload: number
    unload_name: string
    cargo_type: number
    cargo_type_name: string
}

export type Vehicle = {
    id: number
    truck_number: string
    truck_type_name: string
}

export type Client = { id: number; name: string }

export type ReysFormValues = {
    client: number | null
    loading: number | null
    unloading: number | null
    cargo_type: number | null
    vehicle: number | null
    date: string
    direction: number | null
    status: string | null
    type: number | null
    out_of_contract: boolean
}

export const ORDER_STATUS_OPTIONS: { id: string; labelKey: string }[] = [
    { id: "-1", labelKey: "status.draft" },
    { id: "0", labelKey: "status.pending" },
    { id: "1", labelKey: "status.started" },
    { id: "5", labelKey: "status.loading_status" },
    { id: "6", labelKey: "status.on_road" },
    { id: "7", labelKey: "status.unloading_status" },
    { id: "2", labelKey: "fin.edit_reys.status_finished" },
    { id: "3", labelKey: "status.cancelled" },
]

export const ORDER_TYPE_OPTIONS: { id: number; labelKey: string }[] = [
    { id: 1, labelKey: "status.loaded" },
    { id: 2, labelKey: "status.empty" },
]


export const withCurrent = (
    options: { id: number; name: string }[],
    id: number | null | undefined,
    name: string | null | undefined,
    deletedLabel: string,
) =>
    id && !options.some((option) => option.id === id) ?
        [...options, { id, name: `${name ?? id} (${deletedLabel})` }]
    :   options
