

export type PaginationProps = {
    totalPages?: number | undefined
    paramName?: string
    disabled?: boolean
    page_sizes?: number[]
    pageSizeParamName?: string
    changePageSize?: boolean
    PageSize?: number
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
    disabled_modules?: string[]
    kassa_mode?: "standard" | "driver_cash"
    kassa_started_at?: string | null
    kassa_version?: number
    investor_version?: number
    kontragent_enabled?: boolean
    bank_enabled?: boolean
    kassa_ui?: string
    uuid?: string
    full_name?: string
    phone?: string | null
    is_global_admin?: boolean
    is_warehouse_owner?: boolean
    tenant?: { schema_name: string; name: string; is_warehouse_owner?: boolean }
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
