export type SearchParams = {
    page?: number
    code?: number
    filter?: string
    year?: string
    id?: string
    position?: string | number
    role_id?: string | number
    status?: string
    date?: string
    employee?: number
    office?: number
    client?: string
    is_archive?: string
    page2?: string
    page_size2?: string
    route_id?: number
    plan_id?: string
    month?: string
    region_id?: number
    last_company_id?: number
    search?: string
    tabs?: "card" | "table"
    day?: string
    page_size?: string
    task?: string
    page_tabs?: string
    distributor?: string
    schedule?: string
    start?: string
    end?: string
    start_date?: string
    end_date?: string
    pipeline?: number
    region?: number
    project?: string
    companies?: string
    worker?: string
    departments?: string
    selected_loading_place?: string
    country?: number
    region_search?: string
    region_page?: string
    region_page_size?: string
    district_search?:string
    order?:number|string
    user_search?:string
    first_name?:string
    payment_type?:string
    expense_type?:string
    expense_page?: string | number
    expense_page_size?: string | number
    driver_search?:string
    tier?:"A"|"B"|"C"|"D"
    customer_search?:string
    cargo_search?:string
    unit_search?:string
    catalog_search?:string
    category_search?:string
    country_search?:string
    vehicle_search?:string
    roles_search?:string
    trip?:string|number
    drivers? :string
    truck_type?:string
    from_date ?:string
    to_date?:string
    driver_name?:string
    cashflow_search?:string
    driver?:string
    vehicle?:string
    route_configs_search?:string
    ordering?: string
}

