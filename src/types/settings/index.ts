
export type Driver = {
    lat: string
    long: string
    telegram_username: string
    trailer_type: string
    truck_id: string
    user: {
        id: number
        first_name: string
        last_name: string
        username: string
    }
    timestamp: string
}




// DistrictsType

export type DistrictsType = {
    id: number
    name: string
    region: string | number
    created_at: string
}


// Hr











export type CustomersType = {
    id: number
    name: string
    phone_number: string
    code: string
    lat?: number | null
    lng?: number | null
    radius_m?: number | null
    percent?: number | string | null
    created?: string
    updated?: string
    is_deleted?: false
}

export type UserType = {
    id: number
    password: string
    is_superuser: boolean
    username: string
    first_name: string
    last_name: string
    is_staff: boolean
    is_active: boolean
    role: number
    role_name: string
    inherits_role: boolean
    actions: string[]
}

export type DriversType = {
    id: number
    dismissed_at?: string | null
    dismiss_comment?: string
    driver: DriverInfoType
    password: string
    last_login: string
    is_superuser: boolean
    username: string
    first_name: string
    last_name: string
    date_joined: string
    is_staff: boolean
    is_active: boolean
    role: number
}

export type DriverInfoType = {
    passport_serial: string
    pinfl: string
    phone: string
    relative_phone_1?: string | null
    relative_phone_2?: string | null
    relative_contact_1?: string | null
    relative_contact_2?: string | null
    driver_license: string
    driver_license_date: string
    experience: string
    hired_at?: string | null
    can_go_abroad?: boolean
    note?: string
    photo?: string | null
    middle_name?: string
    birth_date?: string | null
    marital_status?: string
    address?: string
    license_issued_date?: string | null
    license_categories?: string[]
    has_adr?: boolean
    has_international?: boolean
    previous_jobs?: { company: string; position: string; period: string; leave_reason: string }[]
    vehicle_brands?: string
    can_repair?: boolean | null
    ready_for_long_trips?: boolean | null
    had_accident?: boolean | null
    accident_note?: string
    health?: string
    health_note?: string
    convicted?: boolean | null
    convicted_note?: string
    experience_months?: number | null
}

// SETTING/LOCATION

// regions

export type RegionsType = {
    id: number
    name: string
    country: number
    parent?: number | string | null
    parent_name?: string | null
    viloyat_name?: string
    children_count?: number
    lat?: number | null
    lng?: number | null
    radius_m?: number | string | null
    address?: string | null
    has_location?: boolean
}

// district


export type DistributorType = {
    id: number
    name: string
    code: string | null
    district_id: number
    district_name: string
    region_id: number
    region_name: string
    lat?: number | null
    lng?: number | null
    radius_m?: number | null
}
