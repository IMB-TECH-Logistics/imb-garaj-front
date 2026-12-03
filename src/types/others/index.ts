

export type PaginationProps = {
    totalPages?: number | undefined
    paramName?: string | undefined
    disabled?: boolean | undefined
    page_sizes?: number[] | undefined
    pageSizeParamName?: string | undefined
    changePageSize?: boolean | undefined
    PageSize?: number | undefined
}

export type User = {
    id: number
    username: string
    first_name: string
    last_name: string
    role: number
    role_name: string
    actions: string[]
    is_superuser: boolean
    disabled_modules?: string[] | undefined
    kassa_mode?: "standard" | "driver_cash" | undefined
    kassa_started_at?: string | null | undefined
    kassa_version?: number | undefined
    investor_version?: number | undefined
    kontragent_enabled?: boolean | undefined
    bank_enabled?: boolean | undefined
    kassa_ui?: string | undefined
    uuid?: string | undefined
    full_name?: string | undefined
    phone?: string | null | undefined
    is_global_admin?: boolean | undefined
    is_warehouse_owner?: boolean | undefined
    tenant?: { schema_name: string; name: string; is_warehouse_owner?: boolean | undefined } | undefined
}


export type ButtonVariant =
    | "default"
    | "outline"
    | "ghost"
    | "link"
    | "destructive"
    | "secondary"
    | null
    | undefined





export type ListResponse<T> = {
    page_size: number
    total_pages: number
    count: number
    results: T[]
}
