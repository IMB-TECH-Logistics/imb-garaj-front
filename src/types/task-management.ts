



export type FormValues = {
    name: string
    is_update: boolean
    background: string
    author?: string
    id: number
    statuses: {
        name: string
        count: number
    }[]
    created_at: string
    users: {
        id: number
        face: string,
        full_name: string,
    }[]
    employees: number[]
}